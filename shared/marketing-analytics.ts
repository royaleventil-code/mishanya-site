// Runs before the GTM container, including before React hydrates the links.
// Only public documents mount it. Keep this bootstrap free of customer values.
export function marketingBootstrap(businessNumber: string) {
  if (!/^\d+$/.test(businessNumber)) throw new Error("Invalid WhatsApp destination");
  return String.raw`
    (function () {
      var page = new URL(location.href);
      // Local design reviews and QA sessions should not count as customer visits.
      if (['localhost', '127.0.0.1', '[::1]'].includes(page.hostname)) return;
      // Tags also read location/referrer on their own. Do not load them on
      // arbitrary query strings, private fragments or a private referring URL.
      var allowed = /^(utm_(source|medium|campaign|content|term|id|source_platform)|gclid|gbraid|wbraid|fbclid|gad_source|gad_campaignid|dclid|msclkid|program|quests|questAge|lang)$/i;
      for (var pair of page.searchParams) {
        var key = pair[0], value = pair[1];
        if (page.pathname === '/gift' && key === 'src' && value === 'party-qr') continue;
        if (!allowed.test(key) || value.length > 512 || /[?:#@&=\/\\]|wa\.me|whatsapp\.com/i.test(value)) return;
      }
      if (page.hash && !/^#[a-z][a-z0-9_-]{0,63}$/i.test(page.hash)) return;
      if (/\/(invite|my-event|admin)([/?#.]|$)|\/\/([^/]+\.)?(wa\.me|whatsapp\.com)\/.+/i.test(document.referrer)) return;
      window.dataLayer = window.dataLayer || [];
      window.gtag = window.gtag || function gtag(){window.dataLayer.push(arguments);};
      window.mishanyaMarketing = true;

      // The public WhatsApp buttons are ordinary anchors. Do not let automatic
      // outbound-link tracking copy the href, its text or phone into gtm.click.
      // stopPropagation leaves native navigation and modifier keys intact.
      function handleLink(event) {
        var link = event.target instanceof Element && event.target.closest('a[href]');
        if (!link) return;
        var url;
        try { url = new URL(link.href); } catch { return; }
        var waMe = url.hostname === 'wa.me';
        var send = /^(api\.|web\.)?whatsapp\.com$/.test(url.hostname);
        if (!waMe && !send && url.protocol !== 'whatsapp:') return;
        event.stopPropagation();
        if (!event.isTrusted || event.defaultPrevented || event.type !== 'click' || event.button !== 0) return;
        if (location.pathname === '/gift' || url.username || url.password || url.port) return;
        var phone = '${businessNumber}';
        var direct = waMe && (url.pathname === '/' + phone || url.pathname === '/' + phone + '/');
        var chat = (send && /^\/send\/?$/.test(url.pathname)) || (url.protocol === 'whatsapp:' && url.hostname === 'send');
        if (url.protocol !== 'https:' && url.protocol !== 'whatsapp:') return;
        if (!(direct && url.protocol === 'https:') && !(chat && url.searchParams.getAll('phone').length === 1 && url.searchParams.get('phone') === phone)) return;
        // GTM maps this to one existing GA4 event. Opening WhatsApp is not a Lead.
        try { window.dataLayer.push({event:'whatsapp_click'}); } catch {}
        try { if (window.fbq) window.fbq('trackCustom', 'WhatsAppClick'); } catch {}
      }
      window.addEventListener('click', handleLink, true);
      window.addEventListener('auxclick', handleLink, true);
    })();
  `;
}
