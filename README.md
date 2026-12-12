# Dry & High Five

Aplicación de acompañamiento digital para personas que desean dejar de beber alcohol. La app combina una interfaz web con un Agente de IA conectado a Telegram que realiza dos check-ins diarios y ofrece un espacio de escucha y seguimiento.

[Sitio web](https://dryandhighfiveaasupport.netlify.app/)

## Descripción

Dry & High Five es una app creada para acompañar a las personas que quieren dejar el alcohol. Su Agente de IA, disponible en Telegram, mantiene contacto diario con el miembro para que pueda expresar cómo se siente y cómo vive su día sin alcohol.
Tu perfil en Dry & High Five es más que un espacio de datos: es tu panel personal de acompañamiento. Desde ahí puedes ver tu racha actual, tus check-ins programados dos veces al día —mañana y noche— y tu estado de onboarding. También puedes personalizar tu foto, el alias con el que quieres que te llamemos y tu nombre completo.
El panel te permite abrir tu bot de Telegram para registrar cómo vas, consultar tu recorrido, revisar tus avances y mantener tu constancia visible. Además, puedes otorgar o retirar tu consentimiento para ser canalizado con autoridades o líneas de ayuda en una emergencia, y realizar donativos para apoyar el proyecto.
Todo está integrado en un entorno privado: solo tú y el panel autorizado pueden ver tu información. Así, tu proceso combina la conversación diaria con el agente en Telegram y una vista clara de tus estadísticas y tu progreso

Cuando el agente detecta señales de una posible recaída, ansiedad o necesidad de atención personal, sugiere al miembro comunicarse con las autoridades correspondientes o con los servicios de apoyo adecuados. La app es una herramienta de acompañamiento y no sustituye la atención profesional ni los servicios de emergencia.

## Características

- Acompañamiento digital para personas que desean dejar de beber alcohol.
- Agente de IA conectado a Telegram.
- Dos check-ins diarios para conocer el estado del miembro.
- Conversación abierta para expresar emociones y experiencias.
- Detección de señales de posible recaída, ansiedad o necesidad de atención personal.
- Recomendaciones para contactar a autoridades o servicios de apoyo.
- Interfaz accesible desde el navegador.
- Planeación de un módulo GPS con consentimiento del miembro.

## Cómo funciona

1. El miembro entra a la app y conoce el servicio.
2. Vincula su cuenta con el Agente de IA en Telegram.
3. Completa su registro y acepta las condiciones de uso.
4. Recibe dos check-ins diarios del agente.
5. Responde cómo se siente y cómo ha sido su día sin alcohol.
6. El agente da seguimiento a la conversación.
7. Si detecta señales de riesgo, sugiere buscar apoyo humano, autoridades o servicios correspondientes.

```mermaid
flowchart TD
    A[Miembro] --> B[App web]
    B --> C[Telegram]
    C --> D[Agente de IA]
    D --> E[Check-in diario]
    E --> F[Conversación y seguimiento]
    F --> G{¿Señales de riesgo?}
    G -- No --> H[Continuar acompañamiento]
    G -- Sí --> I[Sugerir apoyo y contacto con autoridades]
```

## Módulo GPS futuro

Se planea integrar un módulo GPS que permita, con el consentimiento explícito del miembro, compartir su ubicación con las autoridades o servicios de apoyo correspondientes. Esta función deberá incluir controles claros de privacidad y reglas definidas sobre qué información se comparte y con quién.

## Tecnologías

- **Desarrollo:** Lovable.dev
- **Interfaz:** Aplicación web
- **Agente conversacional:** Integración con Telegram
- **Despliegue:** Netlify
- **Otras herramientas:** [completar según el repositorio]

## Ejecución local

```bash
# Clona el repositorio
git clone https://github.com/<usuario>/<repositorio>.git

# Entra al directorio
cd <repositorio>

# Instala las dependencias
npm install

# Inicia el servidor de desarrollo
npm run dev
```

> Ajusta los comandos si el proyecto utiliza otro gestor de paquetes.

## Variables de entorno

Crea un archivo `.env` en la raíz del proyecto:

```env
TELEGRAM_BOT_TOKEN=tu_token
DATABASE_URL=tu_url
API_KEY=tu_api_key
```

> Agrega únicamente las variables que utilice el proyecto y nunca publiques credenciales reales.

## Estructura del proyecto

```text
.
├── public/
├── src/
│   ├── components/
│   ├── pages/
│   ├── services/
│   └── styles/
├── package.json
└── README.md
```

> Modifica esta estructura para que coincida con la del repositorio.

## Pruebas recomendadas

- Verificar el registro y la vinculación con Telegram.
- Confirmar que el agente realice los dos check-ins diarios.
- Probar respuestas sobre un día sin alcohol.
- Probar escenarios de ansiedad y posible recaída.
- Revisar que el agente recomiende apoyo cuando detecte riesgo.
- Validar el tono empático y claro de las respuestas.
- Comprobar el funcionamiento en celular y computadora.
- Revisar los avisos de privacidad y consentimiento.

> No utilices datos personales reales ni simules una emergencia verdadera durante las pruebas.

## Roadmap

- [ ] Mejorar la personalización de los check-ins.
- [ ] Ampliar la detección de señales de riesgo.
- [ ] Integrar el módulo GPS con consentimiento del miembro.
- [ ] Conectar con autoridades y servicios de apoyo.
- [ ] Agregar un panel de seguimiento para el miembro.
- [ ] Incorporar recursos educativos sobre consumo de alcohol.
- [ ] Traducir la app a más idiomas.

## Privacidad y consentimiento

La app debe informar con claridad qué datos recopila, cómo los utiliza y con quién los comparte. Cualquier función de geolocalización o contacto con terceros debe activarse únicamente con el consentimiento explícito del miembro.

## Aviso importante

Dry & High Five es una herramienta de acompañamiento. No sustituye la atención médica, psicológica ni los servicios de emergencia. Si una persona se encuentra en peligro inmediato, debe contactar a los servicios de emergencia de su localidad.

## Contribuciones

Las contribuciones son bienvenidas:

1. Haz un fork del repositorio.
2. Crea una rama para tu cambio.
3. Realiza tus modificaciones.
4. Envía un pull request con una descripción clara.

## Licencia

Este proyecto se distribuye bajo la licencia [completar].

## Contacto

- **Sitio web:** [dryandhighfiveaasupport.netlify.app](https://dryandhighfiveaasupport.netlify.app/)
- **Correo:** [completar]
- **Telegram:** [completar]

---

Un espacio para acompañar, escuchar y avanzar un día a la vez.
