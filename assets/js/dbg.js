(function () {
  var $ = function (id) { return document.getElementById(id); };

  // Old Chirpy theme registered a service worker; remove it so visitors get the new design.
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.getRegistrations().then(function (rs) { rs.forEach(function (r) { r.unregister(); }); }).catch(function () {});
  }

  // mobile menu
  var burger = $('burger'), nav = $('site-nav');
  if (burger && nav) {
    var setMenu = function (open) {
      nav.classList.toggle('open', open);
      burger.setAttribute('aria-expanded', open);
      burger.textContent = open ? 'CLOSE' : 'MENU';
    };
    burger.addEventListener('click', function () { setMenu(!nav.classList.contains('open')); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('open')) { setMenu(false); burger.focus(); }
    });
    // a tap outside only closes the menu; it does not follow the link underneath
    document.addEventListener('click', function (e) {
      if (!nav.classList.contains('open') || nav.contains(e.target) || burger.contains(e.target)) return;
      e.preventDefault(); e.stopPropagation(); setMenu(false);
    }, true);
  }

  // the blacklight: follows the pointer over the headline, or lights the whole stage from the button
  var stage = $('stage'), lamp = $('lamp');
  if (stage && lamp) {
    var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var size = function () { return Math.max(70, Math.min(190, stage.clientWidth * 0.15)); };
    var at = { x: -200, y: stage.clientHeight * 0.3, r: size() };
    var rest = (stage.getAttribute('data-rest') || '0.52 0.8').split(' '); // where the lamp stops, as parts of the width and height
    var to = { x: stage.clientWidth * rest[0], y: stage.clientHeight * rest[1], r: at.r };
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
    var full = function () { return Math.hypot(stage.clientWidth, stage.clientHeight); };
    var aim = function (e) {
      if (lit()) return;
      var b = stage.getBoundingClientRect();
      to.x = e.clientX - b.left; to.y = e.clientY - b.top; move(0.22);
    };
    stage.addEventListener('pointermove', aim);
    stage.addEventListener('pointerdown', aim);
    lamp.hidden = false;
    lamp.addEventListener('click', function () {
      var on = !lit();
      lamp.classList.toggle('on', on);
      lamp.textContent = on ? 'Turn off the blacklight' : 'Turn on the blacklight';
      to.r = on ? full() : size(); move(0.12);
    });
    window.addEventListener('resize', function () {
      to.x = Math.min(to.x, stage.clientWidth * 0.9); to.y = Math.min(to.y, stage.clientHeight * 0.9);
      to.r = lit() ? full() : size(); move(0.22);
    });
    move(0.045);
  }

  // hovered blocks light up from the point where the pointer came in
  document.addEventListener('pointerover', function (e) {
    var box = e.target.closest('.card, .list a, .slabs a, .project-card, .post-nav a, .chips a, .more-link');
    if (!box || box.contains(e.relatedTarget)) return;
    var lightOn = box.matches('.card') && box.querySelector('.bits') || box, b = lightOn.getBoundingClientRect();
    box.style.setProperty('--mx', (e.clientX - b.left) + 'px');
    box.style.setProperty('--my', (e.clientY - b.top) + 'px');
  });

  // home filters
  var flt = $('flt'), grid = $('grid'), empty = $('empty');
  if (flt && grid) {
    flt.addEventListener('click', function (e) {
      var c = e.target.getAttribute('data-c'); if (!c) return;
      [].forEach.call(flt.children, function (b) { b.classList.toggle('on', b === e.target); b.setAttribute('aria-pressed', b === e.target); });
      var shown = 0;
      [].forEach.call(grid.children, function (card) {
        var ok = c === '*' || card.getAttribute('data-c') === c;
        card.classList.toggle('hide', !ok); if (ok) shown++;
      });
      if (empty) empty.style.display = shown ? 'none' : 'block';
    });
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
      viewer.classList.remove('zoomed');
      viewer.showModal();
      closeButton.focus();
    };

    closeButton.addEventListener('click', function () { viewer.close(); });
    viewerImage.addEventListener('click', function () { viewer.classList.toggle('zoomed'); });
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
    // how far into the post you are, shown on the header edge
    var siteHead = document.querySelector('.site-head'), body = $('post-body');
    var read = function () {
      var b = body.getBoundingClientRect(), span = b.height - window.innerHeight * 0.6;
      siteHead.style.setProperty('--read', Math.max(0, Math.min(1, span > 0 ? (window.innerHeight * 0.4 - b.top) / span : 0)));
    };
    siteHead.classList.add('reading');
    window.addEventListener('scroll', read, { passive: true }); read();

    // numbered h2 badges
    var n = 0;
    [].forEach.call(prose.querySelectorAll('h2'), function (h) {
      n++; var s = document.createElement('span'); s.className = 'no'; s.textContent = (n < 10 ? '0' : '') + n; h.insertBefore(s, h.firstChild);
    });

    // languages the highlighter does not know (YARA, KQL) get the same frame
    [].forEach.call(prose.querySelectorAll('pre > code[class^="language-"]'), function (code) {
      if (code.closest('.highlighter-rouge')) return;
      var pre = code.parentNode, box = document.createElement('div');
      box.className = code.className + ' highlighter-rouge plain';
      pre.parentNode.insertBefore(box, pre); box.appendChild(pre);
    });

    // code block header bars + copy
    [].forEach.call(prose.querySelectorAll('div.highlighter-rouge'), function (blk) {
      var m = (blk.className.match(/language-([\w+#-]+)/) || [])[1] || 'code';
      var bar = document.createElement('div'); bar.className = 'ph';
      var lab = document.createElement('span'); lab.textContent = m === 'plaintext' ? 'text' : m;
      var btn = document.createElement('button'); btn.type = 'button'; btn.textContent = 'copy';
      btn.addEventListener('click', function () {
        var code = blk.querySelector('td.rouge-code pre, td.code pre') || blk.querySelector('pre');
        var txt = code ? code.innerText : '';
        var done = function () { btn.textContent = 'copied'; btn.classList.add('ok'); setTimeout(function () { btn.textContent = 'copy'; btn.classList.remove('ok'); }, 1400); };
        if (navigator.clipboard) navigator.clipboard.writeText(txt).then(done).catch(function () {});
      });
      bar.appendChild(lab); bar.appendChild(btn); blk.insertBefore(bar, blk.firstChild);
      var scroller = blk.querySelector('pre');
      if (scroller && scroller.scrollWidth > scroller.clientWidth) scroller.tabIndex = 0; // keyboard scrolling
    });

    // wide tables scroll with the keyboard too
    [].forEach.call(prose.querySelectorAll('table:not(.rouge-table)'), function (t) {
      if (t.scrollWidth > t.clientWidth) t.tabIndex = 0;
    });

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
        var head = toc.querySelector('.t');
        head.addEventListener('click', function () { head.setAttribute('aria-expanded', toc.classList.toggle('open')); });
        var onScroll = function () {
          var cur = null;
          for (var i = 0; i < links.length; i++) { if (links[i][0].getBoundingClientRect().top < 120) cur = links[i][1]; else break; }
          if (window.scrollY > 0 && window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) cur = links[links.length - 1][1];
          links.forEach(function (x) { x[1].classList.toggle('on', x[1] === cur); });
          if (cur) { var r = cur.getBoundingClientRect(), tr = toc.getBoundingClientRect(); if (r.top < tr.top || r.bottom > tr.bottom) toc.scrollTop += r.top - tr.top - 60; }
        };
        window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
      }
    }
  }

  // search on the archives page
  var finder = $('finder'), find = $('find');
  if (finder && find) {
    finder.hidden = false;
    find.addEventListener('input', function () {
      var words = find.value.toLowerCase().split(/\s+/).filter(Boolean), total = 0;
      [].forEach.call(document.querySelectorAll('.list'), function (list) {
        var shown = 0;
        [].forEach.call(list.children, function (row) {
          var ok = words.every(function (w) { return row.getAttribute('data-find').indexOf(w) !== -1; });
          row.hidden = !ok; if (ok) shown++;
        });
        list.hidden = !shown; list.previousElementSibling.hidden = !shown; total += shown;
      });
      $('found').textContent = words.length ? total + (total === 1 ? ' post found' : ' posts found') : '';
    });
  }

  // back to top
  var top = $('top-btn');
  if (top) {
    window.addEventListener('scroll', function () { top.classList.toggle('show', window.scrollY > 900); }, { passive: true });
    top.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); });
  }
})();
