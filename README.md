# Welcome to your Lovable project

## Donativos con pey / CoDi

Páginas: `/donar` y `/gracias`. El checkout hospedado usa la API oficial:
- Documentación: https://docs.pey.mx/docs/api/create-payment-link/
- Especificación: https://docs.pey.mx/openapi.json
- Portal correcto: https://portal.pey.mx (no `portal.pey.mc`).

### Configuración segura
1. En portal.pey.mx, configura una cuenta de cobro y crea una API key vinculada a ella. Los métodos disponibles dependen de esa cuenta: CoDi requiere cuenta mexicana; tarjetas requieren la cuenta de tarjetas del proveedor. No uses las cuentas de prueba de terceros de los tutoriales: el dinero no se devuelve.
2. Guarda `CODI_API_KEY` en Lovable Cloud → Secrets mediante el formulario seguro. No la pegues en el chat, GitHub, `.env` del cliente ni variables `VITE_`.
3. Despliega la función `donation-checkout`. No requiere merchant ID: la cuenta está vinculada a la clave. `.env.example` documenta variables sin credenciales. No se usa webhook: se consulta `GET /payment-link/{id}` desde Cloud y solo `PAID` confirma el donativo.
4. Realiza una prueba autorizada con un monto pequeño y tu propia cuenta de cobro; comprueba cobro, retorno, cancelación y confirmación. Los cobros de pey son reales; no hay un modo de prueba inventado.

### Netlify
Netlify sirve únicamente el frontend; la clave permanece en Cloud, no debes agregarla a las variables del sitio. Usa comando de build `bun run build` y carpeta `dist`. `public/_redirects` permite abrir `/donar` y `/gracias` directamente. Las variables públicas de conexión de la app conservan su configuración actual. El dominio de Netlify indicado está permitido en la función; para otro dominio actualiza la lista permitida y vuelve a desplegarla.

`netlify.toml` fija el comando, la carpeta publicada y la redirección de todas las páginas a React, incluyendo `/auth`, `/admin` y `/reset-password`. Publica el último commit conectado al sitio; la versión anterior responde 404 al abrir `/auth` directamente.

Para que Google y los enlaces por correo regresen a Netlify, abre Lovable Cloud → Users → Auth settings → Advanced → Redirect URLs y agrega `https://dryandhighfiveaasupport.netlify.app/**`. Esta dirección externa no se agrega automáticamente y no se puede modificar desde las herramientas del agente. El inicio con Google usa el intermediario administrado de la app publicada, no un endpoint inexistente en Netlify; no necesita claves privadas en el cliente.

### Privacidad, verificación y pendientes
Verificación realizada: formulario en móvil y escritorio, selección de montos, anonimato, cancelación y retorno sin comprobante; seis pruebas automatizadas aprobadas. Cloud reactivado y función desplegada. La llamada real a pey devuelve HTTP 400 con tipo `INVALID_STATE`; no se abrió checkout ni se hizo ningún cargo. Pendiente revisar el estado de la cuenta de cobro en portal.pey.mx y repetir la prueba. La respuesta no permite confirmar la causa concreta del estado inválido.

El anonimato omite nombre y correo al enviar metadata; no oculta identidad bancaria al proveedor. No se guardan números de tarjeta ni se publican dedicatorias. El navegador conserva solamente el ID y una firma de referencia para verificar el resultado, no datos del donante. Si se borra ese almacenamiento o se abre otro navegador, la página no da por pagado un donativo sin referencia. Cambiar la API key invalida las firmas previas; consulta esos pagos en pey.

TODO antes de lanzar: publicar aviso de privacidad, términos y política de devoluciones aprobados por el propietario; completar una prueba real con la cuenta de cobro activa. La función no es un mecanismo de protección anti-bots: el origen permitido no autentica al remitente; evalúa protección anti-abuso con el proveedor antes de campañas públicas masivas. Si se requiere webhook más adelante, implementar firma según documentación vigente y persistencia idempotente antes de activarlo; no hay un endpoint ficticio.

## Project info

**URL**: https://lovable.dev/projects/REPLACE_WITH_PROJECT_ID

## How can I edit this code?

There are several ways of editing your application.

**Use Lovable**

Simply visit the [Lovable Project](https://lovable.dev/projects/REPLACE_WITH_PROJECT_ID) and start prompting.

Changes made via Lovable will be committed automatically to this repo.

**Use your preferred IDE**

If you want to work locally using your own IDE, you can clone this repo and push changes. Pushed changes will also be reflected in Lovable.

The only requirement is having Node.js & npm installed - [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating)

Follow these steps:

```sh
# Step 1: Clone the repository using the project's Git URL.
git clone <YOUR_GIT_URL>

# Step 2: Navigate to the project directory.
cd <YOUR_PROJECT_NAME>

# Step 3: Install the necessary dependencies.
npm i

# Step 4: Start the development server with auto-reloading and an instant preview.
npm run dev
```

**Edit a file directly in GitHub**

- Navigate to the desired file(s).
- Click the "Edit" button (pencil icon) at the top right of the file view.
- Make your changes and commit the changes.

**Use GitHub Codespaces**

- Navigate to the main page of your repository.
- Click on the "Code" button (green button) near the top right.
- Select the "Codespaces" tab.
- Click on "New codespace" to launch a new Codespace environment.
- Edit files directly within the Codespace and commit and push your changes once you're done.

## What technologies are used for this project?

This project is built with:

- Vite
- TypeScript
- React
- shadcn-ui
- Tailwind CSS

## How can I deploy this project?

Simply open [Lovable](https://lovable.dev/projects/REPLACE_WITH_PROJECT_ID) and click on Share -> Publish.

## Can I connect a custom domain to my Lovable project?

Yes, you can!

To connect a domain, navigate to Project > Settings > Domains and click Connect Domain.

Read more here: [Setting up a custom domain](https://docs.lovable.dev/features/custom-domain#custom-domain)
