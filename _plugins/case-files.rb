# frozen_string_literal: true
#
# Posts with "case: 1" at the top become numbered Case Files (BLA-001).
# The /cases/ page and its menu link only exist once there is a case.

class CaseFiles < Jekyll::Generator
  priority :low

  def generate(site)
    cases = site.posts.docs.select { |post| number(post).positive? }
    cases.each { |post| post.data["case_id"] = format("BLA-%03d", number(post)) }
    site.config["case_files"] = cases.sort_by { |post| [-number(post), post.date] }
    return if cases.empty?

    page = Jekyll::PageWithoutAFile.new(site, site.source, "cases", "index.html")
    page.data.merge!("layout" => "cases", "title" => "Case Files", "description" => "Numbered research from #{site.config['title']}, each with its evidence and how sure we are.")
    site.pages << page
  end

  private

  def number(post)
    post.data["case"].to_s.strip[/\A(?:BLA-)?(\d+)\z/i, 1].to_i
  end
end
