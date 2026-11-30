function analyzeEmail() {
  // Intentar obtener el contenedor principal del correo (Gmail u Outlook)
  const emailBody = document.querySelector('.a3s.aiL') || // Selector común en Gmail
                    document.querySelector('[role="main"]') || 
                    document.body;

  const text = emailBody.innerText.toLowerCase();
  const links = Array.from(emailBody.querySelectorAll('a'));

  let riskScore = 0;
  let reasons = [];

  // 1. Detección de palabras de urgencia o ingeniería social
  const urgentKeywords = [
    'cuenta suspendida', 'verifica tu cuenta', 'actividad inusual',
    'acción requerida', 'contraseña expirará', 'urgente',
    'haz clic aquí para evitar', 'ganador', 'actualiza tus datos bancarios',
    'account suspended', 'verify your account', 'unusual activity'
  ];

  const foundKeywords = urgentKeywords.filter(kw => text.includes(kw));
  if (foundKeywords.length > 0) {
    riskScore += foundKeywords.length * 15;
    reasons.push(`Lenguaje de urgencia/alerta detectado: "${foundKeywords.slice(0, 3).join(', ')}"`);
  }

  // 2. Análisis de enlaces (Discrepancia entre texto visible y URL real, IPs, acortadores)
  const shorteners = ['bit.ly', 'tinyurl.com', 't.co', 'goo.gl', 'ow.ly', 'is.gd'];
  const ipRegex = /^https?:\/\/(\d{1,3}\.){3}\d{1,3}/;

  let suspiciousLinksCount = 0;

  links.forEach(link => {
    const href = link.href || '';
    const linkText = (link.innerText || '').trim().toLowerCase();

    if (!href || href.startsWith('mailto:') || href.startsWith('#')) return;

    try {
      const urlObj = new URL(href);
      const hostname = urlObj.hostname.toLowerCase();

      // Enlace apunta a una dirección IP directa
      if (ipRegex.test(href)) {
        riskScore += 40;
        reasons.push(`Enlace apunta directamente a una dirección IP (${hostname}).`);
      }

      // Uso de acortadores de URL
      if (shorteners.some(s => hostname.includes(s))) {
        riskScore += 25;
        reasons.push(`Uso de acortador de enlaces (${hostname}), oculta el destino real.`);
      }

      // Texto del enlace muestra una URL distinta al destino real
      if (linkText.startsWith('http') && !linkText.includes(hostname)) {
        riskScore += 35;
        reasons.push(`Enlace engañoso: el texto dice "${linkText}" pero redirige a "${hostname}".`);
      }

      // Conexión no segura (HTTP)
      if (urlObj.protocol === 'http:') {
        riskScore += 15;
        suspiciousLinksCount++;
      }

    } catch (e) {
      // URL malformada
    }
  });

  if (suspiciousLinksCount > 0) {
    reasons.push(`Se encontraron ${suspiciousLinksCount} enlace(s) sin cifrado HTTPS.`);
  }

  // 3. Solicitud de información sensible
  const sensitiveTerms = ['tarjeta de crédito', 'cvv', 'número de seguro social', 'clave de acceso', 'pin'];
  if (sensitiveTerms.some(term => text.includes(term))) {
    riskScore += 25;
    reasons.push('El correo solicita datos financieros o credenciales sensibles.');
  }

  // Limitar puntuación máxima a 100
  riskScore = Math.min(riskScore, 100);

  return {
    score: riskScore,
    reasons: [...new Set(reasons)] // Eliminar duplicados
  };
}

// Escuchar peticiones desde el popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'scan_email') {
    const result = analyzeEmail();
    sendResponse(result);
  }
  return true;
});