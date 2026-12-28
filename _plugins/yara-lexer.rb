# frozen_string_literal: true

# Colours for ```yara blocks. Rouge, the highlighter Jekyll uses, does not know YARA.
require 'rouge'

module Rouge
  module Lexers
    class Yara < RegexLexer
      title 'YARA'
      desc 'YARA rules'
      tag 'yara'
      aliases 'yar'
      filenames '*.yar', '*.yara'

      WORDS = %w[
        all and any ascii at base64 base64wide condition contains defined endswith entrypoint false
        filesize for fullword global icontains iendswith iequals import in include istartswith matches
        meta nocase none not of or private rule startswith strings them true wide xor
        int8 int16 int32 int8be int16be int32be uint8 uint16 uint32 uint8be uint16be uint32be
      ].freeze

      state :root do
        rule %r/\s+/, Text
        rule %r{//.*$}, Comment::Single
        rule %r{/\*.*?\*/}m, Comment::Multiline
        rule %r/"(\\.|[^"\\\n])*"/, Str::Double
        rule %r{(=)(\s*)(/(?:\\.|[^/\\\n])+/[is]*)} do
          groups Operator, Text, Str::Regex
        end
        rule %r{(matches)(\s*)(/(?:\\.|[^/\\\n])+/[is]*)} do
          groups Keyword, Text, Str::Regex
        end
        rule %r/(=)(\s*)(\{[0-9A-Fa-f?~\s\[\]()|\-]+\})/ do
          groups Operator, Text, Str::Other
        end
        rule %r/[$#@!]\w*\*?/, Name::Variable
        rule %r/0x\h+/, Num::Hex
        rule %r/\d+(KB|MB)?/, Num
        rule(/[A-Za-z_]\w*/) { |m| token(WORDS.include?(m[0]) ? Keyword : Name) }
        rule %r/./, Punctuation
      end
    end
  end
end
