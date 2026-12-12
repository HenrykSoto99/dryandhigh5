# Acceso a la app
- [x] Corregir bloqueo de sesión y ojillo; pruebas de regresión aprobadas y cuenta de prueba llega a su panel.
- [x] Corregir intermediario de Google para Netlify; Google abre su pantalla de acceso en la app publicada.
- [ ] Completar acceso en Netlify: requiere publicar el último commit y añadir https://dryandhighfiveaasupport.netlify.app/** a Redirect URLs en Cloud; se verificó rechazo redirect_uri is not allowed.

# Donativos
- [x] Crear página Donar, accesos y agradecimiento con estados claros.
- [x] Implementar checkout y confirmación según documentación oficial de pey.
- [x] Conectar la API key mediante formulario seguro y reactivar Cloud con autorización.
- [x] Documentar configuración segura y Netlify; agregar ejemplo sin secretos.
- [x] Probar montos, anonimato, cancelación y retorno en móvil/escritorio.
- [ ] Completar checkout y pago confirmado: pey devuelve HTTP 400 INVALID_STATE; requiere revisar cuenta de cobro en portal.pey.mx.
- [ ] Verificar publicación en Netlify: no se dispone de conexión de despliegue a ese sitio.