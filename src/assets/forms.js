/* 表单提交（Formspree）
 * 构建时 build.js 会把 data/settings.json 里的 formQuote / formContact
 * 注入到 window.SITE_FORMS，这里只负责提交与提示。
 * 未填写接口地址时退化为演示模式（弹提示、不发请求），站点不会报错。
 */
(function () {
  var CFG = window.SITE_FORMS || {};
  var EMAIL = window.SITE_EMAIL || '';
  var OK = {
    quote: 'Thank you! Your enquiry has been sent, we will reply within 24 hours.',
    contact: 'Thank you! Your message has been sent.',
    newsletter: 'Thank you for subscribing!'
  };
  var FAIL = 'Sending failed. Please try again later' + (EMAIL ? ', or email us at ' + EMAIL : '') + '.';

  function endpointFor(kind) {
    if (kind === 'quote') return CFG.quote || '';
    // 联系表单与页脚订阅共用「联系表单」接口
    return CFG.contact || CFG.quote || '';
  }

  function setMsg(form, text, ok) {
    var box = form.querySelector('.form-msg');
    if (!box) {
      box = document.createElement('div');
      box.className = 'form-msg';
      form.appendChild(box);
    }
    box.textContent = text || '';
    box.className = 'form-msg' + (text ? (ok ? ' ok' : ' err') : '');
  }

  var forms = document.querySelectorAll('form[data-form]');
  for (var i = 0; i < forms.length; i++) {
    (function (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var kind = form.getAttribute('data-form');
        var url = endpointFor(kind);
        var btn = form.querySelector('button[type="submit"]') || form.querySelector('button');

        if (!url) {
          // 演示模式：还没在后台填接口地址
          alert(OK[kind] || OK.contact);
          form.reset();
          return;
        }

        var data = new FormData(form);
        data.append('_subject', form.getAttribute('data-subject') || ('Website ' + kind));
        data.append('_page', location.href);

        if (btn) {
          btn.setAttribute('data-text', btn.textContent);
          btn.disabled = true;
          btn.textContent = 'Sending...';
        }
        setMsg(form, '', true);

        fetch(url, { method: 'POST', body: data, headers: { Accept: 'application/json' } })
          .then(function (r) {
            return r.json().catch(function () { return {}; }).then(function (j) {
              if (!r.ok) {
                var m = (j && j.errors && j.errors[0] && j.errors[0].message) || 'HTTP ' + r.status;
                throw new Error(m);
              }
              return j;
            });
          })
          .then(function () {
            form.reset();
            setMsg(form, OK[kind] || OK.contact, true);
          })
          .catch(function (err) {
            setMsg(form, FAIL + ' (' + err.message + ')', false);
          })
          .then(function () {
            if (btn) {
              btn.disabled = false;
              btn.textContent = btn.getAttribute('data-text') || 'Submit';
            }
          });
      });
    })(forms[i]);
  }
})();
