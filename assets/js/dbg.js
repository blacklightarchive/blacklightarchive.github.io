(function () {
  var $ = function (id) { return document.getElementById(id); };

  // Old Chirpy theme registered a service worker; remove it so visitors get the new design.
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.getRegistrations().then(function (rs) { rs.forEach(function (r) { r.unregister(); }); }).catch(function () {});
  }

  var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // short messages for screen readers
  var live = document.createElement('p'); live.className = 'announce'; live.setAttribute('role', 'status'); document.body.appendChild(live);

  // mobile menu
  var burger = $('burger'), nav = $('site-nav');
  if (burger && nav) {
    var setMenu = function (open) {
      nav.classList.toggle('open', open);
      burger.setAttribute('aria-expanded', open);
      burger.textContent = open ? 'CLOSE' : 'MENU';
    };
    nav.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
    burger.addEventListener('click', function () { setMenu(!nav.classList.contains('open')); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('open')) { setMenu(false); burger.focus(); }
    });
    // moving on with the Tab key closes it too
    document.addEventListener('keyup', function (e) { if (e.key === 'Tab' && nav.classList.contains('open') && !burger.parentNode.contains(document.activeElement)) setMenu(false); });
    // a tap outside only closes the menu; it does not follow the link underneath
    document.addEventListener('click', function (e) {
      if (!nav.classList.contains('open') || nav.contains(e.target) || burger.contains(e.target)) return;
      e.preventDefault(); e.stopPropagation(); setMenu(false);
    }, true);
  }

  // a light left on stays on for this visit
  var keepLit = function (k, on) { try { sessionStorage.setItem(k, on ? '1' : ''); } catch (e) {} };
  var wasLit = function (k) { try { return sessionStorage.getItem(k) === '1'; } catch (e) { return false; } };

  // the blacklight: off at rest, follows the pointer over the headline, or spreads from the button to light all of it
  var stage = $('stage'), lamp = $('lamp');
  if (stage && lamp) {
    var beam = function () { return Math.max(80, Math.min(190, stage.clientWidth * 0.15)); };
    lamp.hidden = false;
    var rest = function () {
      var b = lamp.getBoundingClientRect(), s = stage.getBoundingClientRect();
      return { x: b.left - s.left + b.width / 2, y: b.top - s.top + b.height / 2, r: 0 };
    };
    var to = rest(), at = rest();
    var ease = 0.045, frame = 0;
    var paint = function () {
      stage.style.setProperty('--lx', at.x + 'px');
      stage.style.setProperty('--ly', at.y + 'px');
      stage.style.setProperty('--lr', at.r + 'px');
    };
    var step = function () {
      var far = 0;
      ['x', 'y', 'r'].forEach(function (k) { var d = to[k] - at[k]; at[k] += d * ease; far = Math.max(far, Math.abs(d)); });
      if (far < 0.5) { at.x = to.x; at.y = to.y; at.r = to.r; frame = 0; } else frame = requestAnimationFrame(step);
      paint();
    };
    var move = function (speed) {
      ease = speed;
      if (still) { at.x = to.x; at.y = to.y; at.r = to.r; paint(); }
      else if (!frame) frame = requestAnimationFrame(step);
    };
    var lit = function () { return lamp.classList.contains('on'); };
    var sw = function (on) { lamp.classList.toggle('on', on); lamp.textContent = on ? 'Turn off the blacklight' : 'Turn on the blacklight'; keepLit('lamp', on); };
    var full = function () { return Math.hypot(stage.clientWidth, stage.clientHeight); };
    var aim = function (e) {
      if (lit()) return;
      if (lamp.contains(e.target)) { to = rest(); move(0.3); return; } // no half circle behind the switch
      var b = stage.getBoundingClientRect();
      to = { x: e.clientX - b.left, y: e.clientY - b.top, r: beam() }; move(0.3);
    };
    stage.addEventListener('pointermove', aim);
    stage.addEventListener('pointerdown', aim);
    ['pointerleave', 'pointercancel'].forEach(function (n) { stage.addEventListener(n, function () { if (!lit()) { to = rest(); move(0.2); } }); });
    lamp.addEventListener('click', function () {
      var on = !lit();
      sw(on);
      to = rest(); if (on) to.r = full();
      move(0.14);
    });
    // a finger has no hover, so a tap on the headline works the switch
    stage.addEventListener('click', function (e) { if (e.pointerType === 'touch' && !lamp.contains(e.target)) lamp.click(); });
    window.addEventListener('resize', function () {
      to = rest(); if (lit()) to.r = full();
      move(0.3);
    });
    if (wasLit('lamp')) { sw(true); to = rest(); to.r = full(); at.x = to.x; at.y = to.y; at.r = to.r; }
    paint();
  }

  var article = document.querySelector('.art');
  if (article) {
    var viewer = document.createElement('dialog');
    viewer.className = 'image-viewer';
    viewer.setAttribute('aria-label', 'Image preview');

    var panel = document.createElement('div');
    panel.className = 'image-viewer-panel';

    var closeButton = document.createElement('button');
    closeButton.type = 'button';
    closeButton.className = 'image-viewer-close';
    closeButton.textContent = 'CLOSE';
    closeButton.setAttribute('aria-label', 'Close image preview');

    var viewerImage = document.createElement('img');
    viewerImage.className = 'image-viewer-image';

    var caption = document.createElement('p');
    caption.className = 'image-viewer-caption';

    panel.appendChild(closeButton);
    panel.appendChild(viewerImage);
    panel.appendChild(caption);
    viewer.appendChild(panel);
    document.body.appendChild(viewer);

    var openViewer = function (image) {
      viewerImage.src = image.currentSrc || image.src;
      viewerImage.alt = image.alt;
      caption.textContent = image.alt || '';
      caption.hidden = !image.alt;
      zoom(false);
      viewer.showModal();
      try { history.pushState({ image: 1 }, ''); } catch (e) {} // Back closes the picture, not the post
      closeButton.focus();
    };

    closeButton.addEventListener('click', function () { viewer.close(); });
    // a reload or Forward can land on the picture's step with no picture open; step back over it
    var skipEmpty = function () { if (viewer.open) viewer.close(); else if (history.state && history.state.image) history.back(); };
    window.addEventListener('popstate', skipEmpty); skipEmpty();
    viewer.addEventListener('close', function () { if (history.state && history.state.image) history.back(); });
    var sizeButton = document.createElement('button');
    sizeButton.type = 'button'; sizeButton.className = 'image-viewer-close image-viewer-size';
    var zoom = function (on) { viewer.classList.toggle('zoomed', on); sizeButton.textContent = on ? 'FIT' : 'FULL SIZE'; };
    var flip = function () { zoom(!viewer.classList.contains('zoomed')); };
    panel.insertBefore(sizeButton, viewerImage);
    sizeButton.addEventListener('click', flip);
    viewerImage.addEventListener('click', flip);
    viewer.addEventListener('cancel', function (e) {
      e.preventDefault();
      viewer.close();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && viewer.open) {
        e.preventDefault();
        viewer.close();
      }
    }, true);
    viewer.addEventListener('click', function (e) {
      if (e.target === viewer || e.target === panel) viewer.close();
    });

    [].forEach.call(article.querySelectorAll('.cover, .prose img'), function (image) {
      var trigger = image.closest('a') || image;
      trigger.classList.add('image-viewer-trigger');
      trigger.setAttribute('aria-haspopup', 'dialog');
      trigger.setAttribute('aria-label', 'Enlarge image: ' + (image.alt || 'image'));
      if (trigger === image) {
        image.tabIndex = 0;
        image.setAttribute('role', 'button');
      }
    });

    article.addEventListener('click', function (e) {
      var trigger = e.target.closest('.image-viewer-trigger');
      if (!trigger || !article.contains(trigger)) return;

      var image = trigger.tagName === 'IMG' ? trigger : trigger.querySelector('img');
      if (!image) return;
      if (trigger.tagName === 'A') e.preventDefault();
      openViewer(image);
    });

    article.addEventListener('keydown', function (e) {
      if (e.target.tagName !== 'IMG' || !e.target.classList.contains('image-viewer-trigger')) return;
      if (e.key !== 'Enter' && e.key !== ' ') return;
      e.preventDefault();
      openViewer(e.target);
    });
  }

  var prose = $('prose');
  if (prose) {
    // numbered h2 badges
    var n = 0;
    [].forEach.call(prose.querySelectorAll('h2'), function (h) {
      n++; var s = document.createElement('span'); s.className = 'no'; s.setAttribute('aria-hidden', 'true'); s.textContent = (n < 10 ? '0' : '') + n; h.insertBefore(s, h.firstChild);
    });

    // skim: the blacklight marks the first sentence of every section
    var skim = $('skim'), marks = 0;
    if (skim) {
      var isText = function (el) { return el.tagName === 'P' && !el.querySelector('img'); };
      [prose].concat([].slice.call(prose.querySelectorAll('h2'))).forEach(function (h) {
        var p = h === prose ? prose.firstElementChild : h.nextElementSibling; // the opening paragraph counts too
        while (p && !/^H[12]$/.test(p.tagName) && !isText(p)) p = p.nextElementSibling;
        if (!p || !isText(p)) return;
        var text = p.textContent, end = text.length, stop, stops = /[.!?](?=["'\u201d\u2019)]*(\s+[A-Z0-9"\u201c]|\s*$))/g;
        while ((stop = stops.exec(text))) {
          var said = text.slice(0, stop.index + 1);
          if (/(\b(e\.g|i\.e|vs|etc|Fig|Dr|Mr|Ms|Mrs|No|cf|approx)|\b[A-Z](\.[A-Z])*)\.$/.test(said)) continue; // not the end of a sentence
          end = stop.index + 1; break;
        }
        var walk = document.createTreeWalker(p, NodeFilter.SHOW_TEXT), node, seen = 0, parts = [];
        while ((node = walk.nextNode()) && seen < end) { parts.push([node, Math.min(node.length, end - seen)]); seen += node.length; }
        parts.forEach(function (x) {
          if (x[1] < x[0].length) x[0].splitText(x[1]);
          var m = document.createElement('span'); m.className = 'key'; x[0].parentNode.insertBefore(m, x[0]); m.appendChild(x[0]);
        });
        marks++;
      });
      var off = document.createElement('button');
      off.type = 'button'; off.className = 'top-btn skim-off'; off.textContent = 'LIGHT OFF';
      document.body.appendChild(off);
      // only between the switch above and the end of the text
      var showOff = function () {
        off.classList.toggle('show', prose.classList.contains('lit') && skim.getBoundingClientRect().bottom < 60 && prose.getBoundingClientRect().bottom > window.innerHeight);
      };
      off.addEventListener('click', function () { setSkim(false); skim.focus({ preventScroll: true }); });
      window.addEventListener('scroll', showOff, { passive: true }); window.addEventListener('resize', showOff);
      var setSkim = function (on) { prose.classList.toggle('lit', on); skim.classList.toggle('on', on); skim.textContent = on ? 'Turn off the blacklight' : 'Skim with the blacklight'; showOff(); keepLit('skim', on); };
      skim.hidden = marks < 3;
      skim.addEventListener('click', function () { setSkim(!prose.classList.contains('lit')); });
      if (!skim.hidden && wasLit('skim')) setSkim(true);
    }

    // languages the highlighter does not know (KQL) get the same frame
    [].forEach.call(prose.querySelectorAll('pre > code[class^="language-"]'), function (code) {
      if (code.closest('.highlighter-rouge')) return;
      var pre = code.parentNode, box = document.createElement('div');
      box.className = code.className + ' highlighter-rouge plain';
      pre.parentNode.insertBefore(box, pre); box.appendChild(pre);
    });

    // wide code and tables: reachable with the keyboard, and a thick edge while there is more to the right
    var areas = 0;
    var scrolls = function (frame, area, name) {
      var label = name + ' ' + (++areas) + ', scrolls sideways';
      var more = function () {
        var wide = area.scrollWidth > area.clientWidth + 2;
        frame.classList.toggle('more', wide && area.scrollLeft + area.clientWidth < area.scrollWidth - 2);
        if (wide) { area.tabIndex = 0; area.setAttribute('role', 'region'); area.setAttribute('aria-label', label); }
        else { area.removeAttribute('tabindex'); area.removeAttribute('role'); area.removeAttribute('aria-label'); }
      };
      area.addEventListener('scroll', more, { passive: true }); window.addEventListener('resize', more); requestAnimationFrame(more);
    };

    // code block header bars + copy
    [].forEach.call(prose.querySelectorAll('div.highlighter-rouge'), function (blk) {
      var m = (blk.className.match(/language-([\w+#-]+)/) || [])[1] || 'code';
      var bar = document.createElement('div'); bar.className = 'ph';
      var lab = document.createElement('span'); lab.textContent = m === 'plaintext' ? 'text' : m;
      var btn = document.createElement('button'); btn.type = 'button'; btn.textContent = 'copy';
      btn.setAttribute('aria-label', 'Copy ' + lab.textContent + ' code');
      btn.addEventListener('click', function () {
        var code = blk.querySelector('td.rouge-code pre, td.code pre') || blk.querySelector('pre');
        var txt = code ? code.innerText : '';
        var done = function () { btn.textContent = 'copied'; live.textContent = 'Copied'; setTimeout(function () { btn.textContent = 'copy'; live.textContent = ''; }, 1400); };
        // no clipboard access: select the code so Ctrl+C works
        var failed = function () {
          if (code) window.getSelection().selectAllChildren(code);
          btn.textContent = 'selected'; live.textContent = 'Could not copy. The code is selected instead.';
          setTimeout(function () { btn.textContent = 'copy'; }, 2400);
        };
        if (navigator.clipboard) navigator.clipboard.writeText(txt).then(done, failed); else failed();
      });
      bar.appendChild(lab); bar.appendChild(btn); blk.insertBefore(bar, blk.firstChild);
      var scroller = blk.querySelector('pre');
      if (scroller) scrolls(blk, scroller, lab.textContent + ' code');
      // numbers are for the eye; a screen reader gets the code alone
      var nums = blk.querySelector('.rouge-gutter'); if (nums) { nums.setAttribute('aria-hidden', 'true'); nums.closest('table').setAttribute('role', 'presentation'); }
    });

    // tables fill the column; wide ones scroll inside their frame, with the keyboard too
    [].forEach.call(prose.querySelectorAll('table:not(.rouge-table)'), function (t, i) {
      var box = document.createElement('div'); box.className = 'tbl';
      t.parentNode.insertBefore(box, t); box.appendChild(t);
      scrolls(box, box, 'Table ' + (i + 1));
    });

    // checklists: name each box after its line
    [].forEach.call(prose.querySelectorAll('.task-list input'), function (box) { box.setAttribute('aria-label', box.parentNode.textContent.trim()); });

    // a "#" next to each heading links straight to it; the heading keeps its own words as its name
    var addAnchors = function () {
      [].forEach.call(prose.querySelectorAll('h2[id], h3[id], h4[id]'), function (h) {
        var t = h.cloneNode(true), no = t.querySelector('.no'); if (no) no.remove();
        var words = t.textContent.trim(), a = document.createElement('a');
        a.className = 'anchor'; a.href = '#' + h.id; a.textContent = '#';
        a.setAttribute('aria-label', 'Link to ' + words); h.setAttribute('aria-label', words); h.appendChild(a);
      });
    };

    // table of contents
    var list = $('toc-list'), toc = $('toc');
    if (list && toc) {
      var hs = prose.querySelectorAll('h2[id], h3[id]');
      if (hs.length < 2) { toc.style.display = 'none'; $('post-body').classList.add('no-toc'); }
      else {
        var links = [];
        [].forEach.call(hs, function (h) {
          var li = document.createElement('li'), a = document.createElement('a');
          a.href = '#' + h.id; a.className = h.tagName === 'H3' ? 'l3' : 'l2';
          var t = h.cloneNode(true), no = t.querySelector('.no'); if (no) no.remove();
          a.textContent = t.textContent.trim();
          li.appendChild(a); list.appendChild(li); links.push([h, a]);
        });
        var head = toc.querySelector('.t'), side = toc.querySelector('.in');
        var label = document.createElement('span'); label.textContent = head.textContent; head.textContent = ''; head.appendChild(label);
        var fold = function (open) { toc.classList.toggle('open', open); if (!wide.matches) head.setAttribute('aria-expanded', open); };
        head.addEventListener('click', function () {
          fold(!toc.classList.contains('open'));
          var on = list.querySelector('.on'); if (on) list.scrollTop += on.getBoundingClientRect().top - list.getBoundingClientRect().top - 60; // a long list opens where you are
        });
        list.addEventListener('click', function (e) { if (e.target.tagName === 'A') fold(false); });
        document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && toc.classList.contains('open')) { fold(false); head.focus(); } });
        document.addEventListener('click', function (e) { if (!toc.contains(e.target)) fold(false); });
        toc.addEventListener('focusout', function (e) { if (e.relatedTarget && !toc.contains(e.relatedTarget)) fold(false); });
        // on a wide screen the list is always open, so its title is not a button
        var wide = window.matchMedia('(min-width:1101px)');
        var asTitle = function () { head.tabIndex = wide.matches ? -1 : 0; if (wide.matches) head.removeAttribute('aria-expanded'); else fold(false); };
        asTitle(); wide.addEventListener('change', asTitle);
        var onScroll = function () {
          var cur = null;
          for (var i = 0; i < links.length; i++) { if (links[i][0].getBoundingClientRect().top < 150) cur = links[i][1]; else break; }
          if (window.scrollY > 0 && window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) cur = links[links.length - 1][1];
          links.forEach(function (x) { x[1].classList.toggle('on', x[1] === cur); if (x[1] === cur) x[1].setAttribute('aria-current', 'location'); else x[1].removeAttribute('aria-current'); });
          var small = window.innerWidth <= 1100; // the side list on a wide screen keeps its title
          toc.classList.toggle('stuck', small && !!cur);
          label.textContent = small && cur ? cur.textContent : 'ON THIS PAGE';
          if (cur && !small) { var r = cur.getBoundingClientRect(), tr = side.getBoundingClientRect(); if (r.top < tr.top || r.bottom > tr.bottom) side.scrollTop += r.top - tr.top - 60; }
        };
        window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
      }
    }
    addAnchors();
  }

  // the sticky bars sit under the header, however tall its text makes it
  var bar = document.querySelector('.site-head');
  if (bar && window.ResizeObserver) new ResizeObserver(function () { document.documentElement.style.setProperty('--head', bar.clientHeight + 'px'); }).observe(bar);

  // search on the archives page. The words stay in the address, so Back returns to the same results
  var finder = $('finder'), find = $('find');
  if (finder && find) {
    finder.hidden = false;
    // the Search link in the menu lands in the box, ready to type
    var toFind = function () { if (location.hash === '#find') find.focus(); };
    toFind(); window.addEventListener('hashchange', toFind);
    document.querySelector('.go-find').addEventListener('click', function () { setTimeout(toFind); }); // also when the address already ends in #find
    var plain = function (t) { return t.toLowerCase().replace(/[#-]+/g, ' '); };
    var all = $('find-all');
    var search = function () {
      var words = plain(find.value).split(/\s+/).filter(Boolean), total = 0;
      [].forEach.call(document.querySelectorAll('.list'), function (list) {
        var shown = 0;
        [].forEach.call(list.children, function (row) {
          var text = plain(row.getAttribute('data-find'));
          var ok = words.every(function (w) { return text.indexOf(w) !== -1; });
          row.hidden = !ok; if (ok) shown++;
        });
        list.hidden = !shown; list.previousElementSibling.hidden = !shown; total += shown;
      });
      $('found').textContent = words.length ? (total ? total + (total === 1 ? ' post found' : ' posts found') : 'No posts match \u201c' + find.value.trim() + '\u201d.') : '';
      all.hidden = !words.length || total > 0;
    };
    var keep = function () {
      var q = find.value.trim();
      try { history.replaceState(null, '', location.pathname + (q ? '?q=' + encodeURIComponent(q) : '') + location.hash); } catch (e) {}
    };
    find.addEventListener('input', function () { search(); keep(); });
    // Enter goes to the first result
    find.addEventListener('keydown', function (e) {
      var hit = e.key === 'Enter' && !e.isComposing && find.value.trim() && document.querySelector('.list:not([hidden]) a:not([hidden])');
      if (hit) { e.preventDefault(); hit.focus(); }
    });
    all.addEventListener('click', function () { find.value = ''; search(); keep(); find.focus(); });
    var asked = new URLSearchParams(location.search).get('q');
    if (asked) { find.value = asked; search(); }
  }

  // folded parts print open
  var opened = [];
  window.addEventListener('beforeprint', function () { opened = [].filter.call(document.querySelectorAll('details'), function (d) { return !d.open; }); opened.forEach(function (d) { d.open = true; }); });
  window.addEventListener('afterprint', function () { opened.forEach(function (d) { d.open = false; }); opened = []; });

  // back to top
  var top = $('top-btn');
  if (top) {
    window.addEventListener('scroll', function () { top.classList.toggle('show', window.scrollY > 900); }, { passive: true });
    top.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: still ? 'auto' : 'smooth' }); });
  }
})();
