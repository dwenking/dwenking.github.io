let frame = document.querySelector('.frame');
let otherFrame, selectPost;

function fit() {
  frame.style.zoom = 1;
  const tools = frame.querySelector('.reader-tools');
  if (innerWidth >= (tools ? 1001 : 1000)) {
    frame.style.zoom = Math.min(1,innerWidth/frame.offsetWidth,innerHeight/frame.offsetHeight);
  }
  if (tools) tools.style.zoom = Math.max(1,0.8 / Number(frame.style.zoom));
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
  const languages = tools.querySelectorAll('button[lang]');
  const labels = {
    'BLOG INDEX':'文章目录', '← HOME':'← 首页', SAMPLE:'示例', TOOLS:'工具', DATABASES:'数据库',
    'AI AGENTS':'AI 智能体', READING:'阅读', DEBUGGING:'调试', DESIGN:'设计', NOTES:'笔记',
    RESEARCH:'研究', SEARCH:'搜索', TESTING:'测试', '← NEWER POST':'← 较新一篇',
    'OLDER POST →':'较早一篇 →', 'LATEST POST →':'最新一篇 →', Blog:'博客',
    'Article navigation':'文章导航', 'Post index':'文章目录', 'Posts by year':'按年份浏览',
    'Read full screen':'全屏阅读', 'Exit full screen':'退出全屏'
  };
  const preference = 'blog-reader-language';
  let post, language = 'en';
  try { if (localStorage.getItem(preference) === 'zh-CN') language = 'zh-CN'; }
  catch { /* Storage can be disabled. */ }

  const menu = reader.querySelector('details');
  menu.append(reader.querySelector('.directory').cloneNode(true));
  menu.addEventListener('click',event => {
    if (event.target.closest('a')) menu.open = false;
  });
  const links = reader.querySelectorAll('.directory a');
  const texts = [...reader.querySelectorAll('[data-zh],.index-sheet header span,summary,a[href="/"],.imprint span,.paper-nav a')]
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

  // Track the first visible block and the fraction already read, even across CSS zoom.
  function keepPlace(change) {
    const copy = post.querySelector('.copy');
    const header = post.querySelector('header');
    const scroller = () => getComputedStyle(copy).overflowY === 'auto' ? copy : document.scrollingElement;
    const edge = () => scroller() === copy ? copy.getBoundingClientRect().top : header.getBoundingClientRect().height;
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
      const scale = copy.getBoundingClientRect().width / copy.offsetWidth;
      target.scrollTop += (after.top + fraction * after.height - edge()) / scale;
    }
  }
  for (const button of languages) button.addEventListener('click',() => {
    if (language === button.lang) return;
    keepPlace(() => {
      language = button.lang;
      translate();
      updateControls();
    });
    try { localStorage.setItem(preference,language); }
    catch { /* Keep this choice in memory for the current visit. */ }
  });

  function setReading(active) {
    keepPlace(() => {
      frame.classList.toggle('reading',active);
      if (!active) fit();
      updateControls();
    });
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
    if (event.key === 'Escape' && frame.classList.contains('reading')) exitReading();
  });

  return function selectPost() {
    const target = document.getElementById(location.hash.slice(1));
    post = target?.matches('.essay') ? target : paper.querySelector('.essay');
    post.querySelector('header').prepend(tools);
    for (const link of links) {
      if (link.hash === '#' + post.id) link.setAttribute('aria-current','page');
      else link.removeAttribute('aria-current');
    }
    post.querySelector('.copy').scrollTop = 0;
    updateControls();
  };
}
