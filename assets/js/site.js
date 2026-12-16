/* 活版印字 · Typography — shared data and interactions */
(function () {
  'use strict';

  var POSTS = {
    beijing: {
      slug: 'beijing',
      title: '背影',
      author: '朱自清',
      date: '2026-11-18',
      tags: ['散文', '现代文学', '亲情'],
      excerpt: '我与父亲不相见已二年余了，我最不能忘记的是他的背影。那年冬天，祖母死了，父亲的差使也交卸了，正是祸不单行的日子……',
      body: [
        '<p>我与父亲不相见已二年余了，我最不能忘记的是他的背影。那年冬天，祖母死了，父亲的差使也交卸了，正是祸不单行的日子。我从北京到徐州，打算跟着父亲奔丧回家。</p>',
        '<p>到徐州见着父亲，看见满院狼藉的东西，又想起祖母，不禁簌簌地流下眼泪。父亲说：“事已如此，不必难过，好在天无绝人之路！”回家变卖典质，父亲还了亏空；又借钱办了丧事。这些日子，家中光景很是惨淡，一半为了丧事，一半为了父亲赋闲。</p>',
        '<h3>浦口车站</h3>',
        '<p>丧事完毕，父亲要到南京谋事，我也要回北京念书，我们便同行。到南京时，有朋友约去游逛，勾留了一日；第二日上午便须渡江到浦口，下午上车北去。父亲因为事忙，本已说定不送我，叫旅馆里一个熟识的茶房陪我同去。他再三嘱咐茶房，甚是仔细。</p>',
        '<blockquote><p>我说道：“爸爸，你走吧。”他望车外看了看，说：“我买几个橘子去。你就在此地，不要走动。”</p></blockquote>',
        '<p>我看见他戴着黑布小帽，穿着黑布大马褂，深青布棉袍，蹒跚地走到铁道边，慢慢探身下去，尚不大难。可是他穿过铁道，要爬上那边月台，就不容易了。他用两手攀着上面，两脚再向上缩；他肥胖的身子向左微倾，显出努力的样子。这时我看见他的背影，我的泪很快地流下来了。</p>',
        '<p>近几年来，父亲和我都是东奔西走，家中光景是一日不如一日。他少年出外谋生，独力支持，做了许多大事。哪知老境却如此颓唐！他触目伤怀，自然情不能自已。情郁于中，自然要发之于外；家庭琐屑便往往触他之怒。</p>',
        '<p>我读到此处，在晶莹的泪光中，又看见那肥胖的、青布棉袍黑布马褂的背影。唉！我不知何时再能与他相见！</p>'
      ].join(''),
      comments: [
        { author: '林间客', time: '2026-11-18 21:14', text: '读到最后一段，总能想起父亲送我上大学那年在站台上挥手的样子。' },
        { author: '迟雨', time: '2026-11-19 08:42', text: '文字不炫技，却句句落在心里。那个爬月台的背影，写的是天下所有父亲。' },
        { author: '阿墨', time: '2026-11-20 16:05', text: '"事已如此，不必难过，好在天无绝人之路"——短短一句，撑起了整个家的体面。' }
      ]
    },
    shijian: {
      slug: 'shijian',
      title: '时间',
      author: '沈从文',
      date: '2026-11-06',
      tags: ['散文', '现代文学', '哲思'],
      excerpt: '一切存在严格地说都需要“时间”。时间证实一切，因为它改变一切。气候寒暑，草木荣枯，人从生到死，都不能缺少时间。',
      body: [
        '<p>一切存在严格地说都需要“时间”。时间证实一切，因为它改变一切。气候寒暑，草木荣枯，人从生到死，都不能缺少时间，都从时间上发生作用。</p>',
        '<p>常说到“生命的意义”或“生命的价值”。其实一个人活下去真正的意义和价值，不过占有几十个年头的时间罢了。生前世界没有他，他无意义和价值可言的；活到不能再活，死去了，世界对他更没有意义和价值了。</p>',
        '<h3>几十个年头</h3>',
        '<p>生命的时间，即一个人所占有的一段短短岁月，如何利用这一段短短岁月，是每个人都应当想一想的事情。有人以为日子漫长，可以随意挥霍；等到回头再看，才知道真正属于自己、由自己支配的光阴，其实并不很多。</p>',
        '<blockquote><p>时间这个东西，既公道又无情：它给每个人一样多，又让每个人用出完全不同的模样来。</p></blockquote>',
        '<p>聪明的人，把时间当作朋友，在有限的日子里做自己认为值得的事；糊涂的人，把时间当作敌人，总觉得日子过得太慢，等到日子真的过完了，又嫌它过得太快。</p>',
        '<p>一个人的生命长度，也许由不得自己；但生命的密度，多少还由得自己。读一本书，走一段路，认真爱一个人，耐心做一件小事，这些都是在时间里留下的刻度。</p>',
        '<p>所以说，生命的意义和价值，并不在占有多少时间，而在于这些时间里，究竟装进了些什么。</p>'
      ].join(''),
      comments: [
        { author: '青苔', time: '2026-11-07 10:22', text: '“生命的密度”，今天被这四个字提醒到了。' },
        { author: '南窗', time: '2026-11-09 19:48', text: '放在书桌旁边当座右铭。时间公道又无情，这话一点不假。' }
      ]
    },
    wagahai: {
      slug: 'wagahai',
      title: '吾輩は猫である',
      author: '夏目漱石',
      date: '2026-10-28',
      tags: ['小说', '日本文学', '随笔'],
      excerpt: '「吾輩は猫である。名前はまだない。どこで生まれたかとんと見当がつかぬ。何でも薄暗いじめじめした所でニャーニャー泣いていた事だけは記憶している。」',
      body: [
        '<p lang="ja">「吾輩は猫である。名前はまだない。どこで生まれたかとんと見当がつかぬ。何でも薄暗いじめじめした所でニャーニャー泣いていた事だけは記憶している。吾輩はここで始めて人間というものを見た。」</p>',
        '<p lang="ja">しかもあとで聞くとそれは書生という人間中で一番獰悪な種族であったそうだ。この書生というのは時々我々を捕えて煮て食うという話である。しかしその当時は何という考もなかったから別段恐しいとも思わなかった。</p>',
        '<h3>猫の見た人間</h3>',
        '<p lang="ja">吾輩は彼の書生以外の人間をまだ見た事がない。この書生は雑司が谷の宿直に勤めていた。彼は時々我々猫を捕まえては台所へ抛り込む。そのたびに吾輩は台所でびっくりしてしまう。</p>',
        '<blockquote><p lang="ja">「吾輩は猫である。名前はまだない。」——この書き出しほど、読む者をすぐに物語の中へ招き入れる一文も少ない。</p></blockquote>',
        '<p>漱石借一只无名猫的眼睛，打量明治时代的知识分子：他们高谈阔论、自命不凡，却常常在琐碎的日常里露出滑稽的底色。猫不评判，只是趴在被炉边，把一切看在眼里。</p>',
        '<p lang="ja">吾輩は猫ながら時々考える事がある。教師というものは実に楽なものだ。人間と生れたら教師となるに限る。こんなに寝ていて勤まるものなら猫にでも出来ぬ事はないと。</p>',
        '<p>一百多年过去，这只猫没有名字，却比许多有名有姓的人活得更久。</p>'
      ].join(''),
      comments: [
        { author: '猫町', time: '2026-10-28 22:03', text: '日文原文和中文串起来读，节奏感太好了。开头一句百读不厌。' },
        { author: '盐汽水', time: '2026-10-30 12:17', text: '“こんなに寝ていて勤まるものなら猫にでも出来ぬ事はない”——被这句笑到，也被冒犯到。' }
      ]
    },
    hetang: {
      slug: 'hetang',
      title: '荷塘月色',
      author: '朱自清',
      date: '2026-10-12',
      tags: ['散文', '现代文学', '写景'],
      excerpt: '这几天心里颇不宁静。今晚在院子里坐着乘凉，忽然想起日日走过的荷塘，在这满月的光里，总该另有一番样子吧。',
      body: [
        '<p>这几天心里颇不宁静。今晚在院子里坐着乘凉，忽然想起日日走过的荷塘，在这满月的光里，总该另有一番样子吧。月亮渐渐地升高了，墙外马路上孩子们的欢笑，已经听不见了；妻在屋里拍着闰儿，迷迷糊糊地哼着眠歌。我悄悄地披了大衫，带上门出去。</p>',
        '<p>沿着荷塘，是一条曲折的小煤屑路。这是一条幽僻的路；白天也少人走，夜晚更加寂寞。荷塘四面，长着许多树，蓊蓊郁郁的。路的一旁，是些杨柳，和一些不知道名字的树。</p>',
        '<h3>月下的荷塘</h3>',
        '<p>曲曲折折的荷塘上面，弥望的是田田的叶子。叶子出水很高，像亭亭的舞女的裙。层层的叶子中间，零星地点缀着些白花，有袅娜地开着的，有羞涩地打着朵儿的；正如一粒粒的明珠，又如碧天里的星星，又如刚出浴的美人。</p>',
        '<blockquote><p>微风过处，送来缕缕清香，仿佛远处高楼上渺茫的歌声似的。</p></blockquote>',
        '<p>月光如流水一般，静静地泻在这一片叶子和花上。薄薄的青雾浮起在荷塘里。叶子和花仿佛在牛乳中洗过一样；又像笼着轻纱的梦。虽然是满月，天上却有一层淡淡的云，所以不能朗照；但我以为这恰是到了好处——酣眠固不可少，小睡也别有风味的。</p>',
        '<p>荷塘的四面，远远近近，高高低低都是树，而杨柳最多。这些树将一片荷塘重重围住；只在小路一旁，漏着几段空隙，像是特为月光留下的。</p>',
        '<p>这样想着，猛一抬头，不觉已是自己的门前；轻轻地推门进去，什么声息也没有，妻已睡熟好久了。</p>'
      ].join(''),
      comments: [
        { author: '听荷', time: '2026-10-12 20:31', text: '通感的用法真是教科书级别，“渺茫的歌声”一出来，鼻子都能闻到荷香了。' },
        { author: '木樨', time: '2026-10-13 09:15', text: '心里颇不宁静的时候读这篇，好像真的跟着走了一趟煤屑路。' },
        { author: '晚风', time: '2026-10-15 23:40', text: '最喜欢“泻”字，一个字就把月光写活了。' }
      ]
    },
    yecai: {
      slug: 'yecai',
      title: '故乡的野菜',
      author: '周作人',
      date: '2026-09-30',
      tags: ['散文', '现代文学', '风物'],
      excerpt: '我的故乡不止一个，凡我住过的地方都是故乡。故乡对于我并没有什么特别的情分，只因钓于斯游于斯的关系，朝夕会面，遂成相识。',
      body: [
        '<p>我的故乡不止一个，凡我住过的地方都是故乡。故乡对于我并没有什么特别的情分，只因钓于斯游于斯的关系，朝夕会面，遂成相识，正如乡村里的邻舍一样，虽然不是亲属，别后有时也要想念到他。</p>',
        '<p>我在浙东住过十几年，南京东京都住过六年，这都是我的故乡；现在住在北京，于是北京就成了我的家乡了。</p>',
        '<h3>荠菜与黄花麦果</h3>',
        '<p>荠菜是浙东人春天常吃的野菜，乡间不必说，就是城里只要有后园的人家都可以随时采食。妇女小儿各拿一把剪刀，一只苗篮，蹲在地上搜寻，是一种有趣味的游戏的工作。</p>',
        '<blockquote><p>那时小孩们唱道：“荠菜马兰头，姊姊嫁在后门头。”后来马兰头有乡人拿来进城售卖了，但荠菜还是一种野菜，须得自家去采。</p></blockquote>',
        '<p>黄花麦果通称鼠曲草，系菊科植物，叶小微圆互生，表面有白毛，花黄色，簇生梢头。春天采嫩叶，捣烂去汁，和粉作糕，称黄花麦果糕。</p>',
        '<p>扫墓时候所常吃的还有一种野菜，俗名草紫，通称紫云英。农人在收获后，播种田内，用作肥料，是一种很被贱视的植物，但采取嫩茎瀹食，味颇鲜美，似豌豆苗。</p>',
        '<p>关于荠菜向来颇有风雅的传说，不过这似乎以吴地为主。小时候听人说，荠菜花时，摘来放在床头，可以驱虫。这些零碎的记忆，如今想来，都带着故乡春天的气味。</p>'
      ].join(''),
      comments: [
        { author: '苜蓿', time: '2026-09-30 18:26', text: '“凡我住过的地方都是故乡”，读到这句愣了一下，然后想起了自己待过的每一个城市。' },
        { author: '小满', time: '2026-10-02 11:02', text: '周作人的散文淡而有味，像清茶，要慢慢喝。' }
      ]
    }
  };

  var ORDER = ['beijing', 'shijian', 'wagahai', 'hetang', 'yecai'];

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  function getPostSlug() {
    var params;
    try { params = new URLSearchParams(window.location.search); } catch (e) { params = null; }
    var slug = params ? params.get('p') : null;
    return (slug && POSTS[slug]) ? slug : 'beijing';
  }

  function createEl(tag, className, text) {
    var el = document.createElement(tag);
    if (className) el.className = className;
    if (text != null) el.textContent = text;
    return el;
  }

  /* ---------------- post page ---------------- */
  function initPostPage() {
    var root = $('[data-page="post"]');
    if (!root || !POSTS.beijing) return;

    var slug = getPostSlug();
    var post = POSTS[slug];
    var state = { comments: post.comments.map(function (c) { return { author: c.author, time: c.time, text: c.text }; }) };

    document.title = post.title + ' · 活版印字';

    $('#post-title').textContent = post.title;
    $('#post-author').textContent = '作者：' + post.author;
    $('#post-date').textContent = '发布于 ' + post.date;
    $('#post-body').innerHTML = post.body;

    var tagBox = $('#post-tags');
    tagBox.textContent = '';
    post.tags.forEach(function (t) {
      var a = createEl('a', 'tag', t);
      a.href = 'tags.html?tag=' + encodeURIComponent(t);
      tagBox.appendChild(a);
    });

    /* prev / next */
    var idx = ORDER.indexOf(slug);
    var prevSlug = idx > 0 ? ORDER[idx - 1] : null;
    var nextSlug = idx >= 0 && idx < ORDER.length - 1 ? ORDER[idx + 1] : null;
    bindPostNav('#nav-prev', prevSlug, '上一篇');
    bindPostNav('#nav-next', nextSlug, '下一篇');

    var listEl = $('#comment-list');
    var countEls = $all('[data-comment-count]');
    var emptyEl = $('#comment-empty');
    var form = $('#comment-form');
    var nameInput = $('#cf-name');
    var emailInput = $('#cf-email');
    var contentInput = $('#cf-content');
    var statusEl = $('#comment-status');
    var counterEl = $('#cf-counter');
    var nameError = $('#err-name');
    var contentError = $('#err-content');
    var submitBtn = $('#cf-submit');

    function renderComments() {
      listEl.textContent = '';
      state.comments.forEach(function (c) {
        var li = createEl('li', 'comment');
        var avatar = createEl('span', 'comment-avatar', c.author.trim().charAt(0).toUpperCase() || '客');
        avatar.setAttribute('aria-hidden', 'true');
        var body = createEl('div', 'comment-body');
        var head = createEl('div', 'comment-head');
        head.appendChild(createEl('span', 'comment-author', c.author));
        head.appendChild(createEl('time', 'comment-time', c.time));
        var text = createEl('p', 'comment-text', c.text);
        body.appendChild(head);
        body.appendChild(text);
        li.appendChild(avatar);
        li.appendChild(body);
        listEl.appendChild(li);
      });
      countEls.forEach(function (el) { el.textContent = String(state.comments.length); });
      emptyEl.hidden = state.comments.length !== 0;
      listEl.hidden = state.comments.length === 0;
    }

    function formatNow() {
      var d = new Date();
      function pad(n) { return n < 10 ? '0' + n : String(n); }
      return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
    }

    function setFieldError(input, errEl, message) {
      if (message) {
        input.setAttribute('aria-invalid', 'true');
        errEl.textContent = message;
        errEl.hidden = false;
      } else {
        input.removeAttribute('aria-invalid');
        errEl.textContent = '';
        errEl.hidden = true;
      }
    }

    function validateName() {
      var v = nameInput.value.trim();
      if (!v) { setFieldError(nameInput, nameError, '请填写昵称。'); return false; }
      if (v.length > 20) { setFieldError(nameInput, nameError, '昵称不能超过 20 个字。'); return false; }
      setFieldError(nameInput, nameError, '');
      return true;
    }

    function validateContent() {
      var v = contentInput.value.trim();
      if (!v) { setFieldError(contentInput, contentError, '评论内容不能为空，写点什么吧。'); return false; }
      if (v.length > 500) { setFieldError(contentInput, contentError, '评论过长，请控制在 500 字以内。'); return false; }
      setFieldError(contentInput, contentError, '');
      return true;
    }

    function updateCounter() {
      if (!counterEl) return;
      counterEl.textContent = contentInput.value.length + ' / 500';
    }

    function clearStatus() {
      statusEl.hidden = true;
      statusEl.textContent = '';
      statusEl.className = 'form-status';
    }

    function showStatus(type, message) {
      statusEl.className = 'form-status ' + (type === 'ok' ? 'is-ok' : 'is-err');
      statusEl.textContent = '';
      statusEl.appendChild(document.createTextNode(message));
      statusEl.hidden = false;
    }

    function submitComment() {
      clearStatus();
      var okName = validateName();
      var okContent = validateContent();
      if (!okName || !okContent) {
        var summary = [];
        if (!okName) summary.push({ id: 'cf-name', label: '昵称' });
        if (!okContent) summary.push({ id: 'cf-content', label: '评论内容' });
        statusEl.className = 'form-status is-err';
        statusEl.textContent = '';
        statusEl.appendChild(document.createTextNode('评论未发布，请检查：'));
        var ul = createEl('ul');
        summary.forEach(function (item) {
          var li = createEl('li');
          var a = createEl('a', null, item.label + '未填写或不合法');
          a.href = '#' + item.id;
          a.addEventListener('click', function (ev) {
            ev.preventDefault();
            var target = document.getElementById(item.id);
            if (target) target.focus();
          });
          li.appendChild(a);
          ul.appendChild(li);
        });
        statusEl.appendChild(ul);
        statusEl.hidden = false;
        (okName ? contentInput : nameInput).focus();
        return;
      }

      submitBtn.disabled = true;
      submitBtn.textContent = '发布中…';

      window.setTimeout(function () {
        var comment = {
          author: nameInput.value.trim(),
          time: formatNow(),
          text: contentInput.value.trim()
        };
        state.comments.push(comment);
        renderComments();

        contentInput.value = '';
        updateCounter();
        setFieldError(contentInput, contentError, '');
        submitBtn.disabled = false;
        submitBtn.textContent = '发布评论';
        showStatus('ok', '评论已发布，感谢 ' + comment.author + ' 的分享。');
        var items = $all('.comment', listEl);
        var last = items[items.length - 1];
        if (last) last.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        contentInput.focus();
      }, 320);
    }

    /* validation on blur, not on each keystroke */
    nameInput.addEventListener('blur', validateName);
    contentInput.addEventListener('blur', validateContent);
    contentInput.addEventListener('input', function () {
      updateCounter();
      if (contentInput.getAttribute('aria-invalid') === 'true') validateContent();
    });
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      submitComment();
    });
    /* Enter in the name/email fields should not submit natively in sandbox; keep textarea newline */
    form.addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter' && ev.target === nameInput) {
        ev.preventDefault();
        contentInput.focus();
      }
    });

    renderComments();
    updateCounter();
  }

  function bindPostNav(selector, slug, label) {
    var el = $(selector);
    if (!el) return;
    if (!slug) {
      el.classList.add('disabled');
      el.removeAttribute('href');
      el.setAttribute('aria-disabled', 'true');
      el.setAttribute('tabindex', '-1');
      $('.name', el).textContent = '没有更多了';
      return;
    }
    el.href = 'post.html?p=' + encodeURIComponent(slug);
    $('.name', el).textContent = POSTS[slug].title;
  }

  /* ---------------- tags page ---------------- */
  function initTagsPage() {
    var root = $('[data-page="tags"]');
    if (!root || !$('#tag-cloud')) return;

    var cloud = $('#tag-cloud');
    var list = $('#tag-list');
    var summary = $('#tag-summary');
    var empty = $('#tag-empty');

    var counts = {};
    ORDER.forEach(function (slug) {
      POSTS[slug].tags.forEach(function (t) { counts[t] = (counts[t] || 0) + 1; });
    });
    var allTags = Object.keys(counts).sort(function (a, b) { return counts[b] - counts[a] || a.localeCompare(b, 'zh-Hans-CN'); });

    var params;
    try { params = new URLSearchParams(window.location.search); } catch (e) { params = null; }
    var initial = params ? params.get('tag') : null;
    var active = (initial && counts[initial]) ? initial : null;

    function renderCloud() {
      cloud.textContent = '';
      var allBtn = createEl('button', 'tag');
      allBtn.type = 'button';
      allBtn.dataset.tag = '';
      allBtn.setAttribute('aria-pressed', active === null ? 'true' : 'false');
      allBtn.appendChild(document.createTextNode('全部'));
      var allCount = createEl('span', 'count', String(ORDER.length));
      allBtn.appendChild(allCount);
      cloud.appendChild(allBtn);

      allTags.forEach(function (t) {
        var btn = createEl('button', 'tag');
        btn.type = 'button';
        btn.dataset.tag = t;
        btn.setAttribute('aria-pressed', active === t ? 'true' : 'false');
        btn.appendChild(document.createTextNode(t));
        btn.appendChild(createEl('span', 'count', String(counts[t])));
        cloud.appendChild(btn);
      });
    }

    function renderList() {
      var slugs = ORDER.filter(function (slug) {
        return active === null || POSTS[slug].tags.indexOf(active) !== -1;
      });

      list.textContent = '';
      slugs.forEach(function (slug) {
        var post = POSTS[slug];
        var item = createEl('article', 'filtered-item');
        var h3 = createEl('h3');
        var a = createEl('a', null, post.title);
        a.href = 'post.html?p=' + encodeURIComponent(slug);
        h3.appendChild(a);
        item.appendChild(h3);

        var meta = createEl('p', 'filtered-meta', post.author + ' · 发布于 ' + post.date + ' · ' + post.comments.length + ' 条评论');
        item.appendChild(meta);

        var excerpt = createEl('p', null, post.excerpt);
        item.appendChild(excerpt);

        var tags = createEl('div', 'post-tags');
        post.tags.forEach(function (t) {
          var tagBtn = createEl('a', 'tag', t);
          tagBtn.href = 'tags.html?tag=' + encodeURIComponent(t);
          tagBtn.addEventListener('click', function (ev) {
            ev.preventDefault();
            setActive(t);
          });
          tags.appendChild(tagBtn);
        });
        item.appendChild(tags);
        list.appendChild(item);
      });

      var isEmpty = slugs.length === 0;
      empty.hidden = !isEmpty;
      list.hidden = isEmpty;
      summary.textContent = '';
      var strong = createEl('strong', null, active === null ? '全部文章' : '标签「' + active + '」');
      summary.appendChild(strong);
      summary.appendChild(document.createTextNode(' · 共 ' + slugs.length + ' 篇'));
    }

    function setActive(tag) {
      active = (tag && counts[tag]) ? tag : null;
      try {
        if (active) {
          history.replaceState(null, '', 'tags.html?tag=' + encodeURIComponent(active));
        } else {
          history.replaceState(null, '', 'tags.html');
        }
      } catch (e) { /* URL update is optional metadata; filtering still works */ }
      renderCloud();
      renderList();
      var target = active ? $all('.tag', cloud).filter(function (b) { return b.dataset.tag === active; })[0] : $('.tag', cloud);
      if (target) target.focus();
    }

    cloud.addEventListener('click', function (ev) {
      var btn = ev.target.closest ? ev.target.closest('button.tag') : null;
      if (!btn || !cloud.contains(btn)) return;
      setActive(btn.dataset.tag || null);
    });

    renderCloud();
    renderList();

    var resetBtn = $('#tag-reset');
    if (resetBtn) {
      resetBtn.addEventListener('click', function () { setActive(null); });
    }
  }

  /* ---------------- boot ---------------- */
  function boot() {
    initPostPage();
    initTagsPage();
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
