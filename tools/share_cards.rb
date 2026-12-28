#!/usr/bin/env ruby
# frozen_string_literal: true
#
# Draws a share picture for each post in the built site, so links in chat apps
# show the post's title. Posts with their own "image:" keep that picture.
#
#   ruby tools/share_cards.rb _site
#
# It needs Chrome, which GitHub's build machines have. A post whose picture
# can't be drawn keeps the logo.

require "cgi"
require "fileutils"
require "tmpdir"
require "timeout"

site = File.expand_path(ARGV[0] || "_site")
chrome = [ENV["CHROME"], "google-chrome", "chromium", "chromium-browser"].compact.find { |c| system("command -v '#{c}' >/dev/null 2>&1") }
abort "Chrome isn't installed, so posts keep the logo as their share picture." unless chrome

SIZE = [1200, 630].freeze
LOGO = "/assets/img/blacklightarchive.png"

# The title grows until it fills the space.
def card(site, title, accent)
  <<~HTML
    <!doctype html><meta charset="utf-8"><style>
    @font-face{font-family:G;font-weight:700;src:url("file://#{site}/assets/fonts/space-grotesk-latin-700-normal.woff2")}
    @font-face{font-family:G;font-weight:700;src:url("file://#{site}/assets/fonts/space-grotesk-latin-ext-700-normal.woff2");unicode-range:U+0100-02FF,U+1E00-1EFF}
    *{box-sizing:border-box;margin:0}
    html{background:#{accent}}
    body{width:1200px;height:630px;overflow:hidden;font:700 34px/1 G,sans-serif;color:#000;background:#{accent};position:relative}
    h1{position:absolute;left:56px;top:32px;padding-top:20px;width:1088px;height:425px;overflow:hidden;font-size:44px;line-height:.94;letter-spacing:-.045em;text-transform:uppercase;text-wrap:balance}
    div{position:absolute;left:0;top:470px;width:1200px;height:160px;background:#ebe7dc;border-top:8px solid #000}
    img{position:absolute;left:50%;top:0;height:152px;transform:translateX(-50%);mix-blend-mode:multiply}
    </style><h1>#{CGI.escapeHTML(title)}</h1><div><img src="file://#{site}#{LOGO}" alt=""></div>
    <script>document.fonts.load("700 99px G").then(()=>{const h=document.querySelector("h1");let s=212;const fits=()=>h.scrollHeight<=425&&h.scrollWidth<=1088;do h.style.fontSize=(s-=2)+"px";while(!fits()&&s>44);if(!fits())h.style.overflowWrap="anywhere"})</script>
  HTML
end

css = File.read(File.join(site, "assets/css/dbg.css"), encoding: "utf-8")
green = css[/--uv:\s*(#\h{6})/, 1]
purple = css[/data-accent=purple\]\s*\{\s*--uv:\s*(#\h{6})/, 1]

out = File.join(site, "assets/img/share")
FileUtils.mkdir_p(out)
made = 0
failed = 0
Dir[File.join(site, "posts/*/index.html")].sort.each do |page|
  html = File.read(page, encoding: "utf-8").scrub
  head = html[%r{\A.*?</head>}m] or next
  logo = head[/property="og:image" content="([^"]*#{Regexp.escape(LOGO)})"/, 1] or next
  title = CGI.unescapeHTML(head[/property="og:title" content="([^"]*)"/, 1].to_s)
  next if title.empty?

  accent = html.include?('data-accent="purple"') ? purple : green
  name = "#{File.basename(File.dirname(page))}.png"
  png = File.join(out, name)

  Dir.mktmpdir do |dir|
    File.write(File.join(dir, "card.html"), card(site, title, accent))
    pid = spawn(chrome, "--headless", "--no-sandbox", "--disable-gpu", "--hide-scrollbars", "--allow-file-access-from-files",
                "--force-device-scale-factor=1", "--virtual-time-budget=5000", "--user-data-dir=#{dir}/profile", "--window-size=#{SIZE.join(',')}",
                "--screenshot=#{png}", "file://#{dir}/card.html", %i[out err] => File::NULL)
    Timeout.timeout(20) { Process.wait(pid) }
  rescue Timeout::Error
    Process.kill("KILL", pid)
    Process.wait(pid)
    FileUtils.rm_f(png)
  end

  unless File.file?(png) && File.binread(png, 24)[16, 8].unpack("NN") == SIZE
    FileUtils.rm_f(png)
    warn "#{name}: the picture couldn't be drawn, so this post keeps the logo."
    failed += 1
    abort "Chrome isn't working here, so the remaining posts keep the logo." if made.zero? && failed == 2
    next
  end

  url = logo.sub(LOGO, "/assets/img/share/#{name.gsub(/[^A-Za-z0-9._~-]/) { |c| c.bytes.map { |b| format('%%%02X', b) }.join }}")
  size = %(<meta property="og:image:width" content="#{SIZE[0]}">\n<meta property="og:image:height" content="#{SIZE[1]}">\n<meta property="og:image:alt" content="#{CGI.escapeHTML(title)}">\n)
  File.write(page, html.sub(head) { head.gsub(logo) { url }.sub("</head>") { "#{size}</head>" } })
  made += 1
end
puts "Drew #{made} share picture#{'s' unless made == 1}."
