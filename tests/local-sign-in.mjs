import assert from 'node:assert/strict';

export async function localSignIn(url) {
  const origin = new URL(url).origin;
  assert.ok(['localhost', '127.0.0.1', '[::1]'].includes(new URL(origin).hostname),
    'Estas pruebas requieren el servidor local de Tablia.');
  const response = await fetch(new URL('/signin-with-chatgpt?return_to=%2Feditar', origin), {
    redirect: 'manual',
  });
  const cookie = response.headers.get('set-cookie');
  assert.ok(response.status === 302 && cookie, 'Inicia Tablia con npm run dev para habilitar la sesión de prueba.');
  return cookie.split(';', 1)[0];
}
