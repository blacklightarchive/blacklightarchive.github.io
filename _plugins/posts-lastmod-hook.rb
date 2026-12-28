#!/usr/bin/env ruby
#
# Check for changed posts

Jekyll::Hooks.register :posts, :post_init do |post|

  commit_num = `git rev-list --count HEAD "#{ post.path }"`

  if commit_num.to_i > 1
    lastmod_date = `git log -1 --pretty="%ad" --date=iso "#{ post.path }"`
    post.data['last_modified_at'] = lastmod_date
  end

end

# A bare number such as "tags: [2026]" would stop the build, so read it as text. Drop empty entries
Jekyll::Hooks.register :site, :post_read do |site|
  site.posts.docs.each do |post|
    %w[tags categories].each do |key|
      post.data[key] = post.data[key].map { |v| v.to_s.strip }.reject(&:empty?) if post.data[key].is_a?(Array)
    end
  end
end
