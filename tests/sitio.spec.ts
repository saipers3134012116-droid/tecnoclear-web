import { expect, test, type Page } from '@playwright/test';

const SECCIONES = ['#portada-recorrido', '#confianza', '#servicios', '#tienda', '#negocios', '#quienes-somos', '#contacto'];
const WHATSAPP = /^https:\/\/wa\.me\/57(3112882288|3106071600)(\?text=.+)?$/;

const esMovil = (page: Page) => (page.viewportSize()?.width ?? 1440) < 1024;

test.beforeEach(async ({ context }) => {
  // Nunca salimos a WhatsApp de verdad: la respuesta se simula.
  await context.route('https://wa.me/**', (route) =>
    route.fulfill({ status: 200, contentType: 'text/html', body: '<title>WhatsApp</title>' }),
  );
});

test('recorre todas las secciones y toma capturas', async ({ page }, info) => {
  const errores: string[] = [];
  page.on('pageerror', (error) => errores.push(error.message));

  await page.goto('/');
  await expect(page).toHaveTitle(/TecnoClear/);
  await expect(page.locator('h1')).toBeVisible();
  await expect(page.locator('meta[property="og:image"]')).toHaveCount(1);
  await page.screenshot({ path: info.outputPath('00-portada.png') });

  for (const [i, selector] of SECCIONES.entries()) {
    const seccion = page.locator(selector);
    await expect(seccion).toHaveCount(1);
    await seccion.scrollIntoViewIfNeeded();
    await page.waitForTimeout(500);
    await page.screenshot({ path: info.outputPath(`${String(i + 1).padStart(2, '0')}-${selector.slice(1)}.png`) });
  }

  await page.locator('footer').scrollIntoViewIfNeeded();
  await page.screenshot({ path: info.outputPath('99-pie.png') });

  // Sin scroll horizontal.
  const ancho = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(ancho).toBeLessThanOrEqual(0);
  expect(errores).toEqual([]);
});

test('el enlace "Saltar al contenido" lleva al contenido principal', async ({ page }) => {
  test.skip(esMovil(page), 'Navegación con teclado: solo escritorio');
  await page.goto('/');
  await page.keyboard.press('Tab');
  const saltar = page.getByRole('link', { name: 'Saltar al contenido' });
  await expect(saltar).toBeFocused();
  await expect(saltar).toBeVisible();
});

test('el menú funciona y el botón de WhatsApp siempre está visible', async ({ page }, info) => {
  await page.goto('/');
  const cabecera = page.locator('header').first();
  const whatsapp = cabecera.locator('a[data-whatsapp]');
  await expect(whatsapp).toBeVisible();
  await expect(whatsapp).toHaveAttribute('href', WHATSAPP);

  if (esMovil(page)) {
    const menu = page.locator('#menu');
    await menu.locator('summary').click();
    await expect(menu).toHaveAttribute('open', '');
    const panel = menu.getByRole('navigation', { name: 'Menú' });
    await expect(panel).toBeVisible();
    await page.waitForTimeout(300);
    await page.screenshot({ path: info.outputPath('menu-abierto.png') });

    await panel.getByRole('link', { name: 'Contacto' }).click();
    await expect(menu).not.toHaveAttribute('open', '');
    await expect(page).toHaveURL(/#contacto$/);

    // Escape también lo cierra.
    await menu.locator('summary').click();
    await expect(menu).toHaveAttribute('open', '');
    await page.keyboard.press('Escape');
    await expect(menu).not.toHaveAttribute('open', '');
  } else {
    const nav = cabecera.getByRole('navigation').first();
    for (const nombre of ['Servicios', 'Tienda', 'Para negocios', 'Quiénes somos', 'Contacto']) {
      await expect(nav.getByRole('link', { name: nombre })).toBeVisible();
    }
    await nav.getByRole('link', { name: 'Servicios' }).click();
    await expect(page).toHaveURL(/#servicios$/);
  }

  // Al bajar, el botón de WhatsApp sigue a la vista.
  await page.locator('#tienda').scrollIntoViewIfNeeded();
  await expect(whatsapp).toBeInViewport();
});

test('todos los enlaces de WhatsApp apuntan a los números del negocio', async ({ page }) => {
  await page.goto('/');
  const enlaces = page.locator('a[href*="wa.me"]');
  const total = await enlaces.count();
  expect(total).toBeGreaterThan(15);
  for (const href of await enlaces.evaluateAll((els) => els.map((el) => el.getAttribute('href')))) {
    expect(href).toMatch(WHATSAPP);
  }
});

test('un servicio abre WhatsApp con su nombre en el mensaje', async ({ page, context }) => {
  await page.goto('/');
  const tarjeta = page.locator('#servicios a[href*="wa.me"]').first();
  await tarjeta.scrollIntoViewIfNeeded();
  const nombre = (await tarjeta.textContent())!.trim();
  const [ventana] = await Promise.all([context.waitForEvent('page'), tarjeta.click()]);
  expect(decodeURIComponent(ventana.url())).toContain(nombre);
});

test('el formulario valida y luego abre WhatsApp', async ({ page, context }, info) => {
  await page.goto('/#contacto');
  const formulario = page.locator('#cotizar');
  const enviar = formulario.getByRole('button', { name: /Continuar en WhatsApp/ });
  await enviar.scrollIntoViewIfNeeded();

  // Vacío: muestra los cuatro errores y enfoca el primero.
  await enviar.click();
  for (const id of ['nombre', 'telefono', 'servicio', 'mensaje']) {
    await expect(page.locator(`#${id}-error`)).toBeVisible();
    await expect(page.locator(`#${id}`)).toHaveAttribute('aria-invalid', 'true');
  }
  await expect(page.locator('#nombre')).toBeFocused();
  await page.screenshot({ path: info.outputPath('formulario-errores.png') });

  // Teléfono inválido.
  await page.fill('#nombre', 'Prueba');
  await page.fill('#telefono', '12345');
  await enviar.click();
  await expect(page.locator('#telefono-error')).toContainText('10 dígitos');

  await page.fill('#telefono', '300 000 0000');
  await page.locator('#servicio').selectOption({ index: 1 });
  await page.fill('#mensaje', 'Mensaje de prueba');

  const [ventana] = await Promise.all([context.waitForEvent('page'), enviar.click()]);
  const url = decodeURIComponent(ventana.url());
  expect(url).toMatch(/^https:\/\/wa\.me\/573112882288\?text=/);
  expect(url).toContain('Nombre: Prueba');
  expect(url).toContain('Mensaje: Mensaje de prueba');
  await expect(page.locator('#formulario-estado')).toContainText('Falta un paso');
  await page.screenshot({ path: info.outputPath('formulario-listo.png') });
});
