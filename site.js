let frame = document.querySelector('.frame');
let otherFrame, selectPost;

function fit() {
  frame.style.zoom = 1;
  const tools = frame.querySelector('.reader-tools');
  if (innerWidth >= (tools ? 1001 : 1000)) {
    frame.style.zoom = Math.min(1,innerWidth/frame.offsetWidth,innerHeight/frame.offsetHeight);
  }
  if (tools) {
    tools.style.zoom = Math.max(1,0.8 / Number(frame.style.zoom));
    const paper = tools.closest('.manuscript');
    const margin = tools.closest('.essay').getBoundingClientRect().left - paper.getBoundingClientRect().left;
    paper.classList.toggle('with-margin',margin >= (frame.classList.contains('reading') ? 120 : 62));
    paper.style.setProperty('--outline-zoom',getComputedStyle(tools).zoom);
  }
}

function showPage() {
  const blog = location.pathname.startsWith('/blog/');
  if (blog !== !!frame.querySelector('.reader')) {
    if (!otherFrame) return location.reload();
    frame.classList.remove('reading');
    frame.replaceWith(otherFrame);
    [frame,otherFrame] = [otherFrame,frame];
  }
  if (blog) {
    selectPost ??= setupReader(frame.querySelector('.reader'));
    selectPost();
  } else {
    document.documentElement.lang = 'en';
    document.title = 'Wenqian Deng';
  }
  fit();
}

// Keep both URLs usable on their own and swap the boards only when the next one is ready.
document.addEventListener('click',async event => {
  const link = event.target.closest('.tabs .t4,.reader a[href="/"]');
  if (!link || event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  const url = link.href;
  if (!otherFrame) {
    const start = location.href;
    const page = document.createElement('template');
    try {
      const response = await fetch(url);
      if (response.ok) page.innerHTML = await response.text();
    } catch { /* Fall back to following the link normally. */ }
    if (location.href !== start) return;
    otherFrame = page.content.querySelector('.frame');
    if (!otherFrame) return location.assign(url);
  }
  history.pushState(null,'',url);
  showPage();
  scrollTo(0,0);
  const target = frame.querySelector('.essay:has(.reader-tools)') || frame;
  target.tabIndex = -1;
  target.focus({preventScroll:true});
});
addEventListener('popstate',showPage);
addEventListener('resize',fit);
showPage();

function setupReader(reader) {
  const paper = reader.querySelector('.manuscript');
  const tools = paper.querySelector('.reader-tools');
  const expand = tools.querySelector('.expand');
  const outline = paper.querySelector('#outline');
  const toggle = tools.querySelector('[aria-controls="outline"]');
  const languages = tools.querySelectorAll('button[lang]');
  const labels = {
    'BLOG INDEX':'文章目录', '← HOME':'← 首页', 'AI AGENTS':'AI 智能体', Blog:'博客',
    'Post index':'文章目录', 'Posts by year':'按年份浏览', 'Article outline':'本文大纲',
    'Read full screen':'全屏阅读', 'Exit full screen':'退出全屏'
  };
  const preference = 'blog-reader-language';
  let post, copy, header, active, items = [], language = 'en';
  try { if (localStorage.getItem(preference) === 'zh-CN') language = 'zh-CN'; }
  catch { /* Storage can be disabled. */ }

  const menu = reader.querySelector('details');
  menu.append(reader.querySelector('.directory').cloneNode(true));
  menu.addEventListener('click',event => {
    if (event.target.closest('a')) menu.open = false;
  });
  const links = reader.querySelectorAll('.directory a');
  const texts = [...reader.querySelectorAll('[data-zh],.index-sheet header span,summary,a[href="/"],.imprint span')]
    .map(node => [node,node.textContent,node.dataset.zh || labels[node.textContent]]);
  const regions = [reader,...reader.querySelectorAll('[aria-label]')]
    .filter(node => labels[node.ariaLabel] && node !== expand)
    .map(node => [node,node.ariaLabel]);

  function translate() {
    const chinese = language === 'zh-CN';
    for (const [node,en,zh] of texts) node.textContent = chinese ? zh : en;
    for (const [node,en] of regions) node.ariaLabel = chinese ? labels[en] : en;
    for (const link of links) {
      link.querySelector('em').textContent = document.getElementById('heading-' + link.hash.slice(1)).textContent;
    }
    for (const button of languages) button.setAttribute('aria-pressed',button.lang === language);
    for (const {button,heading} of items) button.textContent = heading.textContent;
  }
  translate();

  function updateControls() {
    document.documentElement.lang = language;
    const section = language === 'zh-CN' ? labels.Blog : 'Blog';
    const title = location.hash === '#' + post.id ? post.querySelector('h1').textContent + ' — ' : '';
    document.title = title + section + ' — Wenqian Deng';
    const action = frame.classList.contains('reading') ? 'Exit full screen' : 'Read full screen';
    expand.title = expand.ariaLabel = language === 'en' ? action : labels[action];
  }

  const scroller = () => getComputedStyle(copy).overflowY === 'auto' ? copy : document.scrollingElement;
  const edge = () => scroller() === copy ? copy.getBoundingClientRect().top : header.getBoundingClientRect().height;
  const scale = () => Number(getComputedStyle(frame).zoom) || 1;
  const atEnd = node => (node.scrollHeight - node.scrollTop - node.clientHeight) * scale() <= 1;

  function highlight(item) {
    if (active === item) return;
    active = item;
    updateOutline();
  }
  // Keep the exact passage for scroll restoration even when only its chapter is shown.
  const currentButton = () => outline.querySelector('[aria-current]');
  function updateOutline() {
    const expanded = frame.classList.contains('reading');
    const current = expanded ? active.button : active.chapter;
    currentButton()?.removeAttribute('aria-current');
    current.setAttribute('aria-current','location');
    const focused = outline.querySelector(':focus');
    for (const {chapter,button} of items) {
      button.hidden = !expanded && button !== chapter;
    }
    if (focused?.hidden) current.focus({preventScroll:true});
    current.scrollIntoView({block:'nearest'});
  }
  function trackOutline() {
    if (!paper.isConnected || !items.length) return;
    const top = edge();
    if (atEnd(scroller())) {
      // Several final headings can share the same maximum scroll position.
      if (!active || active.heading.getBoundingClientRect().top < top - 2) highlight(items.at(-1));
    } else {
      highlight(items.findLast(item => item.heading.getBoundingClientRect().top <= top + 2) || items[0]);
    }
  }
  document.addEventListener('scroll',trackOutline);
  // Transfer focus only after the new layout and reading position are settled.
  function restoreOutlineFocus(focused) {
    if (focused === toggle && !toggle.offsetWidth) currentButton().focus({preventScroll:true});
    else if (outline.contains(focused) && !outline.offsetWidth) toggle.focus({preventScroll:true});
  }
  removeEventListener('resize',fit);
  addEventListener('resize',() => {
    const focused = document.activeElement;
    fit();
    trackOutline();
    restoreOutlineFocus(focused);
  });
  toggle.addEventListener('click',() => {
    toggle.ariaExpanded = toggle.ariaExpanded === 'true' ? 'false' : 'true';
    if (toggle.ariaExpanded === 'true') currentButton().scrollIntoView({block:'nearest'});
  });
  function closeOutline(event) {
    if (toggle.ariaExpanded === 'true' && !toggle.contains(event.target) && !outline.contains(event.target)) {
      toggle.ariaExpanded = 'false';
    }
  }
  document.addEventListener('click',closeOutline);
  document.addEventListener('focusin',closeOutline);

  function jump(item) {
    scroller().scrollTop += (item.heading.getBoundingClientRect().top - edge()) / scale();
    highlight(item);
  }

  // Track the first visible block and the fraction already read, even across CSS zoom.
  function keepPlace(change) {
    if (active && atEnd(scroller()) && active.heading.getBoundingClientRect().top > edge()) {
      change();
      return jump(active);
    }
    const top = edge();
    const started = scroller().scrollTop > 0 && top >= copy.getBoundingClientRect().top;
    const block = started && [...copy.children].find(node => node.getBoundingClientRect().bottom > top);
    const before = block && block.getBoundingClientRect();
    const fraction = before ? (top - before.top) / before.height : 0;
    change();
    const target = scroller();
    if (!block) target.scrollTop = 0;
    else {
      const after = block.getBoundingClientRect();
      target.scrollTop += (after.top + fraction * after.height - edge()) / scale();
    }
    trackOutline();
  }
  for (const button of languages) button.addEventListener('click',() => {
    if (language === button.lang) return;
    keepPlace(() => {
      language = button.lang;
      translate();
      updateControls();
    });
    if (frame.classList.contains('reading')) currentButton().scrollIntoView({block:'nearest'});
    try { localStorage.setItem(preference,language); }
    catch { /* Keep this choice in memory for the current visit. */ }
  });

  function setReading(active) {
    const focused = document.activeElement;
    keepPlace(() => {
      frame.classList.toggle('reading',active);
      fit();
      updateControls();
    });
    updateOutline();
    restoreOutlineFocus(focused);
  }
  function exitReading() {
    if (document.fullscreenElement === paper) document.exitFullscreen();
    else setReading(false);
  }
  expand.addEventListener('click',async () => {
    if (frame.classList.contains('reading')) return exitReading();
    setReading(true);
    if (document.fullscreenEnabled && paper.requestFullscreen) {
      try { await paper.requestFullscreen(); }
      catch { /* The in-window reader is already active. */ }
    }
  });
  document.addEventListener('fullscreenchange',() => {
    if (!document.fullscreenElement && frame.classList.contains('reading')) setReading(false);
  });
  document.addEventListener('keydown',event => {
    if (event.key !== 'Escape') return;
    if (toggle.ariaExpanded === 'true' && toggle.offsetWidth) {
      toggle.ariaExpanded = 'false';
      toggle.focus();
    } else if (frame.classList.contains('reading')) exitReading();
  });

  return function selectPost() {
    const target = document.getElementById(location.hash.slice(1));
    post = target?.matches('.essay') ? target : paper.querySelector('.essay');
    copy = post.querySelector('.copy');
    header = post.querySelector('header');
    header.prepend(tools,outline);
    outline.replaceChildren();
    active = null;
    let chapter;
    items = [...copy.querySelectorAll('h2,h3,h4')].map(heading => {
      const button = document.createElement('button');
      if (heading.matches('h2')) chapter = button;
      button.type = 'button';
      button.className = heading.localName;
      button.textContent = heading.textContent;
      const item = {button,heading,chapter};
      button.addEventListener('click',() => {
        toggle.ariaExpanded = 'false';
        jump(item);
        heading.tabIndex = -1;
        heading.focus({preventScroll:true});
      });
      outline.append(button);
      return item;
    });
    for (const link of links) {
      if (link.hash === '#' + post.id) link.setAttribute('aria-current','page');
      else link.removeAttribute('aria-current');
    }
    copy.scrollTop = 0;
    copy.addEventListener('scroll',trackOutline);
    updateControls();
    trackOutline();
  };
}
