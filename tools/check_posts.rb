#!/usr/bin/env ruby
# frozen_string_literal: true
#
# Looks through the posts for common mistakes before the site is built.
#
#   ruby tools/check_posts.rb
#
# ERROR stops the deploy, so the site stays as it was until the file is fixed.
# WARNING is only a note. To let a harmless key through (for example one from a
# malware sample), write "checked: true" in the first five lines of the file,
# or list the file in _data/checked.yml.

require "date"
require "set"
require "time"
require "yaml"

ENV["TZ"] = "Asia/Manila"
Dir.chdir(File.expand_path("..", __dir__))

SECRETS = {
  "a private key" => /-----BEGIN (?:[A-Z]+ )*PRIVATE KEY(?: BLOCK)?-----/,
  "an Amazon key" => /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/,
  "a GitHub token" => /\b(?:gh[pousr]_[A-Za-z0-9]{36,}|github_pat_[A-Za-z0-9_]{40,})/,
  "a GitLab token" => /\bglpat-[A-Za-z0-9_-]{20,}/,
  "a Google key" => /\bAIza[0-9A-Za-z_-]{35}/,
  "a Slack token" => /\bxox[abeoprs]-[A-Za-z0-9-]{20,}/,
  "a Discord webhook" => %r{discord(?:app)?\.com/api/webhooks/\d+/[\w-]{40,}},
  "a Telegram bot token" => /\b\d{8,10}:AA[A-Za-z0-9_-]{33}\b/
}.freeze

SAFE_HOSTS = /(?:\A|\.)(?:virustotal\.com|abuse\.ch|github\.com|github\.io|mitre\.org|nist\.gov|cve\.org|microsoft\.com|google\.com|any\.run|hybrid-analysis\.com|tria\.ge|socket\.io|(?:asp|vb|ado|microsoft)\.net)\z|\Acommand\.com\z/i
OCTET = /(?:25[0-5]|2[0-4]\d|1?\d?\d)/
IPV4 = /(?<![\d.])(?:#{OCTET}\.){3}#{OCTET}(?![\d.])/
LOCAL_IP = /\A(?:0|10|127|255|169\.254|192\.168|172\.(?:1[6-9]|2\d|3[01])|8\.8\.[48]|1\.1\.1)\./
HOST = /(?<![\w.-])(?:[a-z0-9-]+\.)+(?:com|net|org|info|biz|ru|su|cn|xyz|top|site|online|shop|club|icu|cc|io|ph|sg|to|pw|live|store|app|dev|me|tk)(?![\w-]|\.\w)/i

POST_NAME = /\A(\d{2,4}-\d{1,2}-\d{1,2})-(.+)\.[^.]+\z/
TEXT_POST = /\.(?:md|markdown|html)\z/i
STARTER = /\breplace (?:me\b|with (?:the full hash|the request or input|evidence)\b)|\| YYYY-MM-DD \|/i

$found = []

def note(level, file, line, text)
  $found << [level, file, line, text]
end

def utf16?(file)
  ["\xFF\xFE".b, "\xFE\xFF".b].include?(File.binread(file, 2))
end

def read(file)
  raw = File.binread(file)
  text = utf16?(file) ? raw.force_encoding("UTF-16").encode("UTF-8", invalid: :replace, undef: :replace) : raw.force_encoding("UTF-8").scrub("?")
  text.delete_prefix("\uFEFF").gsub("\r\n", "\n")
end

# Returns the settings, the body, the line the body starts on, and the settings as typed.
def split(file, text)
  parts = text.match(/\A---[ \t]*\n(.*?)^(?:---|\.\.\.)[ \t]*(?:\n|\z)/m)
  unless parts
    note(:error, file, 1, "The settings block is missing or not closed. Line 1 must be exactly --- with nothing above it. Put --- on its own line after the last setting too. Phones may turn --- into one long dash, so check that.")
    return
  end
  data = YAML.safe_load(parts[1], permitted_classes: [Date, Time], aliases: true) || {}
  raise ArgumentError, "not a list of settings" unless data.is_a?(Hash)

  parts[1].scan(/^([a-z_]+):/).flatten.tally.select { |_, n| n > 1 }.each_key do |key|
    note(:warning, file, text.lines.rindex { |l| l.start_with?("#{key}:") } + 1, "\"#{key}:\" is written twice, so only the last one counts. Put everything under one \"#{key}:\" line.")
  end
  [data, parts.post_match, parts[0].count("\n") + 1, parts[1]]
rescue Psych::Exception, ArgumentError => e
  note(:error, file, e.respond_to?(:line) ? e.line.to_i + 1 : 2, "The settings at the top can't be read. Look at this line and the one above it. Text with a colon needs straight quotes around it, like \"Name: what it does\". Check that each quote is closed, use spaces instead of tabs, and don't use curly quotes or a backslash.")
  nil
end

def line_of(text, pattern)
  (text.lines.index { |l| l.match?(pattern) } || 0) + 1
end

# nil when the address can't be worked out here
def address(name, data)
  link = data["permalink"].to_s
  return if link.include?(":")
  return link.sub(/index\.html\z/, "") unless link.empty?

  "/posts/#{(data['slug'] || name).to_s.gsub(/[^\p{M}\p{L}\p{Nd}._~!$&'()+,;=@]+/, '-').gsub(/\A-|-\z/, '')}/"
end

def picture_details?(file)
  head = File.binread(file)
  head.include?("Exif\0\0".b) || head.include?("eXIf".b) || (head[8, 4] == "WEBP" && head.include?("EXIF".b))
end

def missing?(path)
  return false unless path.start_with?("/") && !path.start_with?("//")

  file = path.sub(/[?#].*/, "").delete_prefix("/")
  !File.file?(file) && !File.file?(file.gsub(/%(\h\h)/) { $1.hex.chr }.force_encoding("UTF-8"))
end

def yaml(file)
  File.file?(file) ? YAML.safe_load(read(file), permitted_classes: [Date, Time], aliases: true) : nil
rescue Psych::Exception
  note(:error, file, 1, "This file can't be read. Check that each line looks like the examples in it.")
  nil
end

# Prose from the starter files that no finished post would keep. Code and tables are left out.
def starter_lines
  Dir["_drafts/template-*.md"].flat_map { |f| read(f).gsub(/^```.*?^```/m, "").lines }.map(&:strip)
                              .select { |l| l.length > 24 && l !~ /\A(?:[#|`>-]|\{:|image:|categories:|tags:|Write domains)/ }.to_set
end

def labels(data, many, one)
  list = data[many] || (data[one].is_a?(String) ? [data[one]] : data[one])
  list = list.split if list.is_a?(String) && data[many]
  Array(list).map { |v| v.to_s.strip }.reject(&:empty?)
end

def check_post(file, starters, people, seen)
  base = File.basename(file)
  return if base.start_with?(".")

  name = base.match(POST_NAME)
  unless name
    if base.match?(/\AREADME/i) || !base.match?(TEXT_POST)
      note(:warning, file, 1, "This isn't a post, so it doesn't appear on the site. Pictures belong in assets/img/.")
    else
      note(:error, file, 1, "This post won't appear because of its file name. Rename it to look like 2026-12-28-My-Title.md.")
    end
    return
  end
  begin
    day = Date.parse(name[1])
  rescue Date::Error
    return note(:error, file, 1, "#{name[1]} at the start of the file name isn't a real date.")
  end
  return note(:error, file, 1, "This post won't appear because of how the file was saved. Save it again with the encoding set to UTF-8.") if utf16?(file)

  text = read(file)
  data, body, start, raw = split(file, text)
  return if !data || data["published"] == false

  bad = false
  %w[slug permalink].each do |key|
    next if data[key].nil? || data[key].is_a?(String)

    bad = true
    note(:error, file, line_of(text, /^#{key}:/), "Put quotes around the value of #{key}:, like \"#{data[key]}\".")
  end
  %w[title description].each do |key|
    next unless data[key].to_s.strip.empty?

    note(:warning, file, 1, key == "title" ? "There is no title, so the file name is used instead." : "There is no description, so the home page card and link previews use the start of the post.")
  end

  stamp = raw[/^date:[ \t]*(.*)$/, 1]
  stamp = stamp.split(" #").first.to_s.strip if stamp
  plain = stamp.to_s.delete("\"'")
  begin
    raise ArgumentError if stamp&.empty?

    zone = plain.match?(/(?:[+-]\d{2}:?\d{2}|Z|UTC)\z/)
    shown = stamp ? Time.parse(plain) : day.to_time
    note(:warning, file, line_of(text, /^date:/), "The date has a time but no time zone, so the post can stay hidden for up to 8 hours. Add +0800 at the end.") if plain.match?(/\d:\d\d/) && !zone && stamp !~ /\A["']/
    future = shown > Time.now
    note(:warning, file, line_of(text, /^date:/), "This post is dated in the future (#{shown.strftime('%d %b %Y')}). It stays hidden until the next push after that date.") if future
  rescue ArgumentError
    note(:error, file, line_of(text, /^date:/), "The date can't be read. Write it like 2026-12-28 09:00:00 +0800, or remove the line.")
  end
  url = address(name[2], data) unless bad
  seen[:address][url] << [file, future] if url

  lines = text.lines
  leftover = lines.each_index.select { |i| starters.include?(lines[i].strip) || lines[i].match?(STARTER) }.map { |i| i + 1 }
  note(:warning, file, leftover.first, "Text from the starter file is still here, on line#{'s' if leftover.size > 1} #{leftover.join(', ')}.") if leftover.any?

  who = data["author"]
  note(:warning, file, line_of(text, /^author:/), "\"#{who}\" isn't in _data/authors.yml, so the name shows exactly as typed.") if who.is_a?(String) && !people.include?(who)

  cover = data["image"].is_a?(Hash) ? data["image"]["path"] : data["image"]
  if cover && !cover.is_a?(String)
    note(:error, file, line_of(text, /^image:/), "Write image: as an address, like /assets/img/name.png.")
  elsif cover
    note(:warning, file, line_of(text, /^image:/), "The picture #{cover} isn't in the repository. Check the spelling, including capital letters.") if missing?(cover)
  end

  files = data["files"]
  if files && !(files.is_a?(Array) && files.all? { |f| f.is_a?(String) && f.start_with?("/assets/") })
    note(:error, file, line_of(text, /^files:/), "The files: list isn't written correctly. Put each file on its own line, like \"  - /assets/intel/name/indicators.csv\".")
  else
    Array(files).select { |f| missing?(f) }.each { |f| note(:warning, file, line_of(text, /#{Regexp.escape(f)}/), "The file #{f} isn't in the repository. Check the spelling, including capital letters.") }
  end

  changes = data["changes"]
  if changes && !(changes.is_a?(Array) && changes.all? { |c| c.is_a?(Hash) && c["date"].is_a?(Date) && !c["note"].to_s.strip.empty? })
    note(:error, file, line_of(text, /^changes:/), "The changes: list isn't written correctly. Copy this shape, including the dash and spaces: \"  - date: 2026-12-28\" and on the next line \"    note: What you corrected.\"")
  end

  if data.key?("case")
    number = data["case"].to_s.strip[/\A(?:BLA-)?(\d+)\z/i, 1].to_i
    zeros = raw[/^case:[ \t]*0+([1-9]\d*)/, 1]
    if number.zero?
      note(:warning, file, line_of(text, /^case:/), "Write case: as a whole number from 1 up, like case: 1. Until then this post isn't a case.")
    else
      note(:warning, file, line_of(text, /^case:/), "Write case: #{zeros}, without zeros in front. It shows as BLA-#{format('%03d', number)} now.") if zeros && data["case"].is_a?(Integer)
      other = seen[:case][number]
      note(:error, file, line_of(text, /^case:/), "Case #{number} is already used by #{other}. Give this post the next free number.") if other
      seen[:case][number] ||= file
    end
    note(:warning, file, line_of(text, /^confidence:/), "Write confidence: as high, moderate or low.") if data["confidence"] && !%w[high moderate low].include?(data["confidence"].to_s.downcase)
    note(:warning, file, line_of(text, /^last_checked:/), "Write last_checked: as a date, like 2026-12-28.") if data["last_checked"] && !data["last_checked"].is_a?(Date)
    note(:warning, file, line_of(text, /^last_checked:/), "last_checked: is in the future.") if data["last_checked"].is_a?(Date) && data["last_checked"] > Date.today
  elsif data["confidence"] || data["last_checked"]
    note(:warning, file, line_of(text, /^(?:confidence|last_checked):/), "confidence: and last_checked: only show on a case. Add a line like case: 1.")
  end
  if data.key?("puzzle")
    z = data["puzzle"]
    if !z.is_a?(Hash) || z["text"].to_s.strip.empty?
      note(:warning, file, line_of(text, /^puzzle:/), "The puzzle needs a text: line under puzzle:, with two spaces in front.")
    end
  end

  { "category" => %w[categories category], "tag" => %w[tags tag] }.each do |kind, (many, one)|
    if [data[many], data[one]].compact.any? { |v| !v.is_a?(String) && !v.is_a?(Array) }
      note(:error, file, line_of(text, /^(?:#{many}|#{one}):/), "Write #{many}: with square brackets, like #{many}: [Malware Analysis].")
      next
    end
    labels(data, many, one).each do |label|
      slug = label.downcase.gsub(/[^\p{L}\p{Nd}]+/, "-").gsub(/\A-|-\z/, "")
      first = (seen[kind][slug] ||= label)
      note(:warning, file, line_of(text, /^(?:#{many}|#{one}):/), "The #{kind} \"#{label}\" shares a page with \"#{first}\". Use one spelling.") if first != label
    end
  end

  check_body(file, body, start)
end

def check_body(file, body, start)
  section = nil
  fence = false
  body.each_line.with_index(start) do |l, i|
    fence = !fence if l.match?(/\A\s*(?:```|~~~)/)
    if !fence && (level = l[/\A(\#{1,6})\s/, 1]&.size)
      section = nil if section && level <= section
      section ||= level if l.match?(/\bindicators?\b|\bIOCs?\b/i)
    end
    unless fence
      l.gsub(/`[^`]*`/, "").scan(/!\[[^\]]*\]\(\s*<?([^)\s>]+)/) do |(pic)|
        if pic.match?(%r{\A(?:\./)?assets/})
          note(:warning, file, i, "The picture address must start with a slash, like /#{pic.delete_prefix('./')}.")
        elsif missing?(pic)
          note(:warning, file, i, "The picture #{pic} isn't in the repository. Check the spelling, including capital letters.")
        end
      end
    end
    next unless section

    bare = l.gsub(/\]\([^)]*\)/, "]")
    live = bare.scan(HOST).reject { |h| h.match?(SAFE_HOSTS) }
    live += bare.scan(IPV4).reject { |a| a.match?(LOCAL_IP) } unless bare.match?(/\bversions?\b/i)
    note(:warning, file, i, "This indicator is live: #{live.first}. Write it defanged, such as example[.]com.") if live.any?
  end
end

def check_addresses(seen)
  Dir["_tabs/*.md"].each do |f|
    link = read(f)[/\A---.*?^permalink:\s*(\S+)/m, 1]
    seen[:address][link || "/#{File.basename(f, '.*')}/"].unshift([f, false])
  end
  seen[:address]["/cases/"].unshift(["the Case Files page", false]) if seen[:case].any?
  seen[:address].each do |url, uses|
    next if uses.size < 2

    names = uses.map(&:first).join(", ")
    note(uses.any?(&:last) ? :warning : :error, uses.last.first, 1, "#{uses.size} pages share the address #{url}, so only one would show: #{names}. Give each post its own title in the file name.")
  end
end

def check_file(file, allowed)
  size = File.size(file)
  if file.match?(/\.(?:png|jpe?g|gif|webp|avif)\z/i)
    note(:warning, file, 1, "This picture is #{(size / 1_048_576.0).round(1)} MB, which is slow on a phone. Try to stay under 1 MB.") if size > 1_572_864
    note(:warning, file, 1, "This picture carries hidden camera or editing details, which can include a location. Save it again without them.") if size < 52_428_800 && picture_details?(file)
    return
  end
  return if size > 5_242_880 || file.match?(/\.(?:woff2?|ttf|otf|ico|pdf|zip|mp4|webm)\z/i)

  lines = read(file).lines
  known = allowed.include?(file) || lines.first(5).any? { |l| l.match?(/\bchecked:\s*true\b/) }
  return if known

  lines.each.with_index(1) do |l, i|
    SECRETS.each do |name, pattern|
      next unless l.match?(pattern)

      note(:error, file, i, "This looks like #{name}. If it's real, cancel it now, because this repository is public and removing the line isn't enough. If it's a harmless example, add \"checked: true\" in the first five lines, as a comment if the file isn't a post.")
    end
  end
end

# A mistake in this script must never stop the site from updating.
def guarded(file)
  yield
rescue StandardError => e
  note(:warning, file, 1, "The post check couldn't read this file, so look it over yourself (#{e.class}: #{e.message.lines.first.to_s.strip}).")
end

authors = yaml("_data/authors.yml")
people = authors.is_a?(Hash) ? authors.keys.map(&:to_s) : []
allowed = Array(yaml("_data/checked.yml")).map { |f| f.to_s.delete_prefix("/") }
starters = starter_lines
seen = { case: {}, address: Hash.new { |h, k| h[k] = [] }, "category" => {}, "tag" => {} }

Dir["_posts/**/*"].select { |f| File.file?(f) }.sort.each { |f| guarded(f) { check_post(f, starters, people, seen) } }
guarded("_posts") { check_addresses(seen) }
Dir["{_posts,_drafts,_projects,_tabs,_data,assets,.github}/**/*", "*.{md,yml,html}"].select { |f| File.file?(f) }.sort.each { |f| guarded(f) { check_file(f, allowed) } }

errors, warnings = $found.uniq.partition { |f| f[0] == :error }
on_github = ENV["GITHUB_ACTIONS"] == "true"
clean = ->(s) { s.to_s.gsub("%", "%25").gsub("\r", "%0D").gsub("\n", "%0A") }
(errors + warnings).each do |level, file, line, text|
  if on_github
    puts "::#{level} file=#{clean[file].gsub(':', '%3A').gsub(',', '%2C')},line=#{line}::#{clean[text]}"
  else
    puts "#{level.to_s.upcase} #{file}:#{line}\n  #{text}\n\n"
  end
end

result = if errors.any?
           "Fix #{errors.size} error#{'s' if errors.size > 1} before this can go on the site."
         elsif warnings.any?
           "Nothing here stops the site from updating. #{warnings.size} thing#{'s' if warnings.size > 1} to look at."
         else
           "All posts look fine."
         end
puts result
if ENV["GITHUB_STEP_SUMMARY"]
  File.open(ENV["GITHUB_STEP_SUMMARY"], "a") do |out|
    out.puts "## Post check", "", result, ""
    (errors + warnings).each { |level, file, line, text| out.puts "- **#{level.to_s.capitalize}** `#{file}` line #{line}: #{text.gsub(/[<>&`*_\[\]]/) { |c| "&##{c.ord};" }}" }
  end
end
exit 1 if errors.any?
