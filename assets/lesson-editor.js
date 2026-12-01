/* Lesson Editor — permite à professora logada adicionar/duplicar/excluir
 * slides, editar texto e inserir imagens direto numa apresentação, com a
 * edição salva no Supabase (tabela lesson_overrides + bucket
 * lesson-images) e aplicada automaticamente em qualquer computador que
 * abrir a mesma aula depois.
 *
 * Cada arquivo apresentacao-*.html inclui este script e troca o começo/
 * fim do IIFE de navegação por `window.__lessonInit = function(){...}`
 * + `if(window.LessonEditor){LessonEditor.boot();}else{window.__lessonInit();}`,
 * e expõe `window.__lessonNav` (slides/dots/go) pro editor conseguir
 * recontar os slides depois de adicionar/excluir um.
 *
 * Quem não é professora logada nunca vê o botão "Editar" — a aula abre e
 * funciona exatamente como hoje.
 */
(function () {
  var SUPABASE_URL = 'https://vbqumpzlxseakvmyvkem.supabase.co';
  var SUPABASE_KEY = 'sb_publishable_NjK_Rdqnl1ZCRd9LlUG-fA_OvdYsKvj';
  var BUCKET = 'lesson-images';
  var OVERRIDE_TIMEOUT_MS = 2500;

  function lessonSlug() {
    var m = location.pathname.match(/([^\/]+)\.html$/);
    return m ? m[1] : document.title.replace(/\s+/g, '-').toLowerCase();
  }

  function withTimeout(promise, ms) {
    return new Promise(function (resolve) {
      var done = false;
      var t = setTimeout(function () { if (!done) { done = true; resolve(null); } }, ms);
      promise.then(function (v) { if (!done) { done = true; clearTimeout(t); resolve(v); } },
                   function () { if (!done) { done = true; clearTimeout(t); resolve(null); } });
    });
  }

  function loadSupabaseLib(cb) {
    if (window.supabase && window.supabase.createClient) { cb(); return; }
    var s = document.createElement('script');
    s.src = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2';
    s.onload = cb;
    s.onerror = cb;
    document.head.appendChild(s);
  }

  function getClient() {
    if (!window.supabase || !window.supabase.createClient) return null;
    if (!window.__lessonSb) {
      window.__lessonSb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, {
        auth: {
          persistSession: true,
          storage: window.localStorage,
          autoRefreshToken: true,
          detectSessionInUrl: false,
          lock: function (_n, _t, fn) { return fn(); }
        }
      });
    }
    return window.__lessonSb;
  }

  function injectStyle() {
    if (document.getElementById('le-style')) return;
    var css = ''
      + '.le-toolbar{position:fixed;left:50%;transform:translateX(-50%);bottom:18px;z-index:60;display:none;gap:8px;background:#24213a;padding:10px 14px;border-radius:999px;box-shadow:0 6px 24px rgba(0,0,0,.35);align-items:center;flex-wrap:wrap;max-width:94vw}'
      + 'body.le-editing .le-toolbar{display:flex}'
      + '.le-toolbar button{border:0;border-radius:999px;padding:8px 14px;font-size:13px;font-weight:600;cursor:pointer;background:rgba(255,255,255,.14);color:#fff;font-family:inherit;white-space:nowrap}'
      + '.le-toolbar button:hover{background:rgba(255,255,255,.26)}'
      + '.le-toolbar button.le-save{background:#3C8580}'
      + '.le-toolbar button.le-danger{background:#B9707A}'
      + '.le-toast{position:fixed;left:50%;transform:translateX(-50%);bottom:72px;z-index:61;background:#24213a;color:#fff;padding:8px 16px;border-radius:10px;font-size:13px;opacity:0;pointer-events:none;transition:opacity .25s}'
      + '.le-toast.show{opacity:1}'
      + 'body.le-editing .slide.on{outline:2px dashed rgba(60,133,128,.65);outline-offset:6px}'
      + 'body.le-editing .slide.on[contenteditable="true"]{cursor:text}'
      + '.le-imginput{display:none}'
      + '#editBtn{display:none}';
    var st = document.createElement('style');
    st.id = 'le-style';
    st.textContent = css;
    document.head.appendChild(st);
  }

  function toast(msg) {
    var t = document.querySelector('.le-toast');
    if (!t) { t = document.createElement('div'); t.className = 'le-toast'; document.body.appendChild(t); }
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(t._leTimer);
    t._leTimer = setTimeout(function () { t.classList.remove('show'); }, 2400);
  }

  function currentSlide() { return document.querySelector('.slide.on'); }

  var LessonEditor = {
    boot: function () {
      var slug = lessonSlug();
      function finish() {
        try { window.__lessonInit && window.__lessonInit(); } catch (e) { console.error(e); }
        loadSupabaseLib(function () { LessonEditor._maybeShowEditButton(slug); });
      }
      var fetchOverride = fetch(
        SUPABASE_URL + '/rest/v1/lesson_overrides?lesson_slug=eq.' + encodeURIComponent(slug) + '&select=stage_html',
        { headers: { apikey: SUPABASE_KEY } }
      ).then(function (r) { return r.ok ? r.json() : []; }).catch(function () { return []; });

      withTimeout(fetchOverride, OVERRIDE_TIMEOUT_MS).then(function (rows) {
        if (rows && rows[0] && rows[0].stage_html) {
          var stage = document.getElementById('stage');
          if (stage) stage.innerHTML = rows[0].stage_html;
        }
        finish();
      });
    },

    _maybeShowEditButton: function (slug) {
      var sb = getClient();
      if (!sb) return;
      sb.auth.getSession().then(function (res) {
        var session = res && res.data && res.data.session;
        if (!session) return;
        return sb.from('profiles').select('role').eq('id', session.user.id).maybeSingle().then(function (res2) {
          var profile = res2 && res2.data;
          if (profile && profile.role === 'professora') {
            LessonEditor._setup(sb, slug, session.user.id);
          }
        });
      }).catch(function () {});
    },

    _setup: function (sb, slug, userId) {
      injectStyle();

      var ctl = document.querySelector('.ctl');
      var editBtn = document.getElementById('editBtn');
      if (!editBtn && ctl) {
        editBtn = document.createElement('button');
        editBtn.id = 'editBtn';
        editBtn.type = 'button';
        editBtn.textContent = '✏️ Editar';
        ctl.insertBefore(editBtn, document.getElementById('fsBtn') || null);
      }
      if (!editBtn) return;
      editBtn.style.display = 'inline-block';

      var toolbar = document.createElement('div');
      toolbar.className = 'le-toolbar';
      toolbar.innerHTML =
        '<button type="button" class="le-add">+ Slide</button>' +
        '<button type="button" class="le-dup">Duplicar slide</button>' +
        '<button type="button" class="le-img">🖼️ Imagem</button>' +
        '<button type="button" class="le-danger le-del">Excluir slide</button>' +
        '<button type="button" class="le-save">💾 Salvar</button>' +
        '<button type="button" class="le-close">Fechar edição</button>';
      document.body.appendChild(toolbar);

      var fileInput = document.createElement('input');
      fileInput.type = 'file';
      fileInput.accept = 'image/*';
      fileInput.className = 'le-imginput';
      document.body.appendChild(fileInput);

      var editing = false;

      function setEditable(on) {
        var s = currentSlide();
        if (s) s.contentEditable = on ? 'true' : 'false';
      }

      function rebuild(focusIndex) {
        if (window.__lessonNav && window.__lessonNav.rebuild) window.__lessonNav.rebuild(focusIndex);
        setEditable(editing);
      }

      editBtn.addEventListener('click', function () {
        editing = !editing;
        document.body.classList.toggle('le-editing', editing);
        setEditable(editing);
        toast(editing ? 'Modo de edição ligado.' : 'Modo de edição desligado.');
      });

      toolbar.querySelector('.le-close').addEventListener('click', function () {
        editing = false;
        document.body.classList.remove('le-editing');
        setEditable(false);
      });

      toolbar.querySelector('.le-add').addEventListener('click', function () {
        var stage = document.getElementById('stage');
        if (!stage) return;
        var blank = document.createElement('section');
        blank.className = 'slide';
        blank.innerHTML = '<div class="wrap"><h2 contenteditable="true">Novo slide</h2><p contenteditable="true">Clique aqui para escrever.</p></div>';
        var cur = currentSlide();
        if (cur && cur.nextSibling) stage.insertBefore(blank, cur.nextSibling);
        else if (cur) cur.parentNode.insertBefore(blank, cur.nextSibling);
        else stage.appendChild(blank);
        var idx = window.__lessonNav ? window.__lessonNav.indexOf(blank) : undefined;
        rebuild(idx);
        toast('Slide adicionado.');
      });

      toolbar.querySelector('.le-dup').addEventListener('click', function () {
        var cur = currentSlide();
        if (!cur) return;
        var copy = cur.cloneNode(true);
        cur.parentNode.insertBefore(copy, cur.nextSibling);
        var idx = window.__lessonNav ? window.__lessonNav.indexOf(copy) : undefined;
        rebuild(idx);
        toast('Slide duplicado.');
      });

      toolbar.querySelector('.le-del').addEventListener('click', function () {
        var stage = document.getElementById('stage');
        if (!stage) return;
        var all = stage.querySelectorAll('.slide');
        if (all.length <= 1) { toast('Não é possível excluir o último slide.'); return; }
        var cur = currentSlide();
        if (!cur) return;
        if (!window.confirm('Excluir este slide? Isso só vale depois que você clicar em Salvar.')) return;
        var idx = window.__lessonNav ? window.__lessonNav.indexOf(cur) : 0;
        cur.parentNode.removeChild(cur);
        rebuild(Math.max(0, idx - 1));
        toast('Slide excluído.');
      });

      toolbar.querySelector('.le-img').addEventListener('click', function () {
        fileInput.value = '';
        fileInput.click();
      });

      fileInput.addEventListener('change', function () {
        var file = fileInput.files && fileInput.files[0];
        if (!file) return;
        toast('Preparando imagem...');
        toJpegBlob(file).then(function (blob) {
          toast('Enviando imagem...');
          var path = slug + '/' + Date.now() + '-img.jpg';
          return sb.storage.from(BUCKET).upload(path, blob, { upsert: false, contentType: 'image/jpeg' }).then(function (res) {
            if (res.error) { toast('Erro ao enviar imagem: ' + res.error.message); return; }
            var pub = sb.storage.from(BUCKET).getPublicUrl(path);
            var url = pub && pub.data && pub.data.publicUrl;
            if (!url) { toast('Erro ao enviar imagem.'); return; }
            var cur = currentSlide();
            if (!cur) return;
            var host = cur.querySelector('.wrap') || cur;
            var img = document.createElement('img');
            img.src = url;
            img.style.display = 'block';
            img.style.width = '100%';
            img.style.maxWidth = '560px';
            img.style.height = 'auto';
            img.style.borderRadius = '12px';
            img.style.margin = '12px auto';
            host.appendChild(img);
            toast('Imagem inserida. Clique em Salvar para guardar.');
          });
        }).catch(function () {
          toast('Não consegui ler essa foto. Tente outra imagem (ou tire a foto de novo).');
        });
      });

      // Fotos do iPhone/iPad costumam vir em HEIC, que muitos navegadores
      // não exibem direto em <img>. Decodifica (o mesmo decoder que o
      // Safari usa pra abrir a foto) e redesenha como JPEG, formato que
      // qualquer navegador exibe.
      function toJpegBlob(file) {
        return decodeToDrawable(file).then(function (drawable) {
          var w = drawable.width || drawable.naturalWidth;
          var h = drawable.height || drawable.naturalHeight;
          var MAX = 1600;
          if (w > MAX || h > MAX) {
            var scale = Math.min(MAX / w, MAX / h);
            w = Math.round(w * scale);
            h = Math.round(h * scale);
          }
          var canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          canvas.getContext('2d').drawImage(drawable, 0, 0, w, h);
          return new Promise(function (resolve, reject) {
            canvas.toBlob(function (blob) {
              if (blob) resolve(blob); else reject(new Error('toBlob failed'));
            }, 'image/jpeg', 0.85);
          });
        });
      }

      function decodeToDrawable(file) {
        if (window.createImageBitmap) {
          return window.createImageBitmap(file).catch(function () { return decodeViaImgTag(file); });
        }
        return decodeViaImgTag(file);
      }

      function decodeViaImgTag(file) {
        return new Promise(function (resolve, reject) {
          var url = URL.createObjectURL(file);
          var img = new Image();
          img.onload = function () { URL.revokeObjectURL(url); resolve(img); };
          img.onerror = function (e) { URL.revokeObjectURL(url); reject(e); };
          img.src = url;
        });
      }

      toolbar.querySelector('.le-save').addEventListener('click', function () {
        var stage = document.getElementById('stage');
        if (!stage) return;
        var clone = stage.cloneNode(true);
        [].forEach.call(clone.querySelectorAll('[contenteditable]'), function (el) { el.removeAttribute('contenteditable'); });
        [].forEach.call(clone.querySelectorAll('.slide'), function (el) { el.classList.remove('on'); });
        toast('Salvando...');
        sb.from('lesson_overrides').upsert({
          lesson_slug: slug,
          stage_html: clone.innerHTML,
          updated_by: userId
        }, { onConflict: 'lesson_slug' }).then(function (res) {
          if (res.error) { toast('Erro ao salvar: ' + res.error.message); return; }
          toast('Salvo! Já aparece assim em qualquer computador.');
        }).catch(function () { toast('Erro ao salvar.'); });
      });
    }
  };

  window.LessonEditor = LessonEditor;
})();
