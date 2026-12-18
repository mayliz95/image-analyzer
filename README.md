# Image Analyzer

Aplicación web full-stack que permite subir una imagen, analizarla con un servicio de IA
y mostrar las etiquetas (tags) que describen su contenido, cada una con su nivel de confianza.

El usuario elige o arrastra una imagen, pulsa **Analizar** y ve la imagen junto a la lista de
etiquetas, ordenadas de mayor a menor confianza.

## Tecnologías

| Parte | Tecnologías |
| --- | --- |
| Backend | Node.js 26, Express 5.3, TypeScript 7.0, Multer 2.5 |
| Frontend | React 19.3, TypeScript 7.0, Vite 8.4 |
| Servicio de IA | [Imagga](https://imagga.com) (API de etiquetado de imágenes) |
| Pruebas | Vitest 5.1, Supertest (backend), Testing Library (frontend) |
| Calidad | oxlint (frontend) |
| Contenedores | Docker y Docker Compose; nginx sirve el frontend |

Todas las dependencias están fijadas a una versión exacta (sin `^`) para que la instalación sea
reproducible.

## Requisitos previos

- **Node.js 26 o superior** y npm. El archivo `.nvmrc` indica la versión (`nvm use` si usas nvm).
- **Credenciales de Imagga.** Crea una cuenta gratuita en [imagga.com](https://imagga.com) y
  copia la *API Key* y el *API Secret* de tu panel. El plan gratuito permite unas **100 llamadas
  al mes**, así que conviene no abusar de las pruebas manuales.
- **Docker** (opcional), solo si prefieres [ejecutarlo con contenedores](#ejecución-con-docker).

## Instalación y ejecución local

Hay que arrancar el backend y el frontend, cada uno en su propia terminal.

### 1. Backend

```bash
cd backend
npm install
```

Crea el archivo de variables de entorno a partir del ejemplo:

```bash
# macOS / Linux / Git Bash
cp .env.example .env
```

```powershell
# Windows (PowerShell)
Copy-Item .env.example .env
```

Abre `backend/.env` y completa `IMAGGA_API_KEY` e `IMAGGA_API_SECRET` (ver
[Variables de entorno](#variables-de-entorno)). Después arranca el servidor:

```bash
npm run dev
```

La API queda disponible en `http://localhost:3000`. Para comprobarlo:
`http://localhost:3000/api/health` debe responder `{"status":"ok"}`.

### 2. Frontend

En otra terminal:

```bash
cd frontend
npm install
npm run dev
```

Abre **http://localhost:5173** en el navegador. En desarrollo, Vite reenvía las peticiones de
`/api` al backend (`http://localhost:3000`), por lo que no hay que configurar CORS.

### Compilar

```bash
cd backend && npm run build && npm start     # compila a dist/ y arranca la API
cd frontend && npm run build                 # genera frontend/dist
```

## Ejecución con Docker

Alternativa a la instalación manual: levanta el backend y el frontend con un solo comando, sin
instalar Node. Necesitas [Docker Desktop](https://www.docker.com/products/docker-desktop/) (o
Docker Engine con Compose).

1. Crea `backend/.env` y completa tus credenciales de Imagga, como se explica en
   [Variables de entorno](#variables-de-entorno):

   ```bash
   # macOS / Linux / Git Bash
   cp backend/.env.example backend/.env
   ```

   ```powershell
   # Windows (PowerShell)
   Copy-Item backend\.env.example backend\.env
   ```

2. Construye y arranca los dos servicios desde la raíz del proyecto:

   ```bash
   docker compose up --build
   ```

   La primera vez descarga las imágenes base y tarda unos minutos.

3. Abre **http://localhost:8080** en el navegador.

Para detenerlo, pulsa `Ctrl + C` o ejecuta `docker compose down`.

**Cómo funciona.** Hay dos imágenes, una por servicio:

- **`backend`:** Node 26 sobre Alpine, con solo las dependencias de producción y sin usar el
  usuario administrador. Tiene un *healthcheck* sobre `/api/health`.
- **`frontend`:** compila la aplicación y la sirve con nginx, que además reenvía `/api` al
  backend. Como el navegador solo habla con nginx, no hace falta configurar CORS.

Solo se publica el puerto **8080**: el backend queda accesible únicamente desde dentro de Docker.

**Notas**

- Las credenciales se leen de `backend/.env` al arrancar. **No se incluyen en las imágenes**
  (`.dockerignore` excluye cualquier `.env`).
- Dentro de Docker, `PORT` se fija en `3000` aunque `backend/.env` diga otro valor.
- `MAX_UPLOAD_SIZE_MB` admite como máximo 10 MB. nginx acepta 11 MB
  (`client_max_body_size` en `frontend/nginx.conf`) para que el backend sea quien responda el
  error.
- Si editas `backend/.env` con los contenedores en marcha, aplica el cambio con
  `docker compose up -d --force-recreate backend`.

**Problemas frecuentes en Windows.** Docker Desktop funciona sobre WSL 2. Si abajo a la
izquierda aparece *Engine stopped*:

1. Activa la función de Windows (PowerShell como administrador) y reinicia:
   `Enable-WindowsOptionalFeature -Online -FeatureName VirtualMachinePlatform`
2. Instala WSL con `wsl --install` y reinicia si lo pide.
3. Si Docker avisa de que la virtualización está desactivada, actívala en la BIOS/UEFI del equipo
   (suele llamarse *Intel VT-x*, *Virtualization Technology*, *AMD-V* o *SVM Mode*).

### Despliegue

El proyecto no está desplegado, pero las imágenes pueden ejecutarse en cualquier servidor con
Docker (por ejemplo, una instancia EC2) o en un servicio de contenedores. En un entorno real
habría que:

- Pasar `IMAGGA_API_KEY` e `IMAGGA_API_SECRET` como secretos del entorno, nunca en el repositorio
  ni en la imagen.
- Poner HTTPS (certificado y dominio) delante de nginx.
- Mantener nginx como único punto de entrada, de modo que `/api` llegue al backend sin CORS.

## Variables de entorno

Se configuran en `backend/.env` (este archivo está en `.gitignore` y **nunca debe subirse al
repositorio**). `backend/.env.example` sirve de plantilla.

| Variable | Obligatoria | Por defecto | Descripción |
| --- | --- | --- | --- |
| `IMAGGA_API_KEY` | Sí | – | API Key de Imagga. |
| `IMAGGA_API_SECRET` | Sí | – | API Secret de Imagga. |
| `IMAGGA_LANGUAGE` | No | `en` | Idioma de las etiquetas (por ejemplo `es`). |
| `IMAGGA_TAG_LIMIT` | No | `10` | Máximo de etiquetas por imagen. |
| `IMAGGA_TIMEOUT_MS` | No | `30000` | Tiempo máximo de espera a Imagga, en milisegundos (máximo `120000`). |
| `PORT` | No | `3000` | Puerto en el que escucha la API. |
| `MAX_UPLOAD_SIZE_MB` | No | `5` | Tamaño máximo de la imagen, en MB (máximo `10`). |

Si falta alguna variable obligatoria, o una numérica no es un entero positivo (o supera su
máximo), el servidor no arranca y muestra un mensaje explicativo.

Si subes `MAX_UPLOAD_SIZE_MB`, sube también `IMAGGA_TIMEOUT_MS`: las imágenes grandes tardan más
y, si se agota el tiempo, la API responde `504`.

## API

### `POST /api/analyze`

Recibe una imagen como `multipart/form-data` en el campo **`image`**.

```bash
curl -X POST -F "image=@foto.jpg" http://localhost:3000/api/analyze
```

En PowerShell usa `curl.exe` en lugar de `curl`.

**Respuesta correcta (`200`):**

```json
{
  "tags": [
    { "label": "perro", "confidence": 0.98 },
    { "label": "mascota", "confidence": 0.91 },
    { "label": "parque", "confidence": 0.47 }
  ]
}
```

`confidence` va de 0 a 1.

**Errores.** Siempre se devuelven como `{ "error": "mensaje" }`:

| Código | Cuándo ocurre |
| --- | --- |
| `400` | No se envió ninguna imagen, o se envió en un campo distinto de `image`. |
| `413` | La imagen supera el tamaño máximo (5 MB por defecto). |
| `415` | El archivo no es una imagen JPEG o PNG. |
| `502` | El servicio de IA falló, no está disponible o devolvió una respuesta inválida. |
| `504` | El servicio de IA no respondió a tiempo (30 segundos por defecto). |
| `500` | Error inesperado del servidor (el detalle solo se registra en el log, no se envía). |

### `GET /api/health`

Devuelve `{"status":"ok"}`. Sirve para comprobar que el servidor está en marcha.

### `GET /api/config`

Devuelve el tamaño máximo de imagen que acepta el servidor, por ejemplo
`{"maxUploadSizeBytes":5242880}`. El frontend lo consulta al cargar, así que el límite se
configura solo en el backend (`MAX_UPLOAD_SIZE_MB`).

### Formatos admitidos

Solo **JPEG y PNG**, comprobados por el contenido real del archivo y no por su extensión. Imagga
no procesó GIF ni WebP en las pruebas, por lo que se rechazan con un `415`.

## Pruebas

```bash
cd backend && npm test
cd frontend && npm test
cd frontend && npm run lint
```

Las pruebas **no llaman a Imagga ni consumen tu cuota**: el servicio externo se sustituye por
dobles de prueba.

Para ver la cobertura, ejecuta `npm run test:coverage` en `backend` o en `frontend`. El informe
no cuenta las propias pruebas ni los archivos de arranque (`server.ts` y `main.tsx`), que solo
conectan piezas ya probadas por separado.

## Estructura del proyecto

```
image-analyzer/
├── docker-compose.yml    Levanta backend y frontend con un solo comando
├── backend/
│   ├── Dockerfile        Imagen del backend (compila y deja solo lo necesario)
│   └── src/
│       ├── analyzers/    Integración con Imagga (cliente HTTP, errores y timeout)
│       ├── errors/       AppError: errores con código HTTP y mensaje seguro
│       ├── middleware/   Subida de archivos (límite de tamaño) y manejo central de errores
│       ├── routes/       Endpoints POST /api/analyze y GET /api/config
│       ├── types/        Contrato de la respuesta y de los analizadores
│       ├── utils/        Detección del formato de imagen por su firma
│       └── config.ts     Lectura y validación de las variables de entorno
└── frontend/
    ├── Dockerfile        Imagen del frontend (compila y lo sirve con nginx)
    ├── nginx.conf        Sirve la web y reenvía /api al backend
    └── src/
        ├── api/          Llamadas al backend (análisis y límite de tamaño) y errores para el usuario
        ├── components/   ImageUploader, AnalyzeButton y ResultsPanel (con su CSS y pruebas)
        ├── types/        Contrato de la respuesta del backend
        └── utils/        Validación de la imagen en el cliente y formato de tamaños
```

## Decisiones de diseño

- **El servicio de IA está detrás de una interfaz** (`ImageAnalyzer`). Cambiar de proveedor
  implica escribir otro analizador, sin tocar la ruta ni el resto de la aplicación.
- **Las imágenes no se guardan en disco.** Se mantienen en memoria el tiempo justo para enviarlas
  a Imagga.
- **Los errores del servidor no filtran detalles internos.** El mensaje que llega al cliente es
  seguro, y la causa real se registra solo en el log del servidor.
- **La validación se hace en ambos lados.** El frontend valida formato y tamaño para ahorrar
  esperas al usuario, y el backend vuelve a validar porque no puede fiarse del cliente. El límite
  de tamaño se configura solo en el backend: el frontend lo consulta en `GET /api/config`.
- **Los mensajes que ve el usuario están en español**, y se eligen según el código de estado de la
  respuesta, no según el texto técnico del servidor.
- **Desarrollo guiado por pruebas.** Cada funcionalidad se desarrolló junto con sus pruebas.

## Flujo de trabajo con Git

Cada funcionalidad se desarrolló en su propia rama (`feature/...`) con commits pequeños y
descriptivos, y se integró en `main` con `git merge --no-ff`, de modo que el historial conserva
el recorrido de cada rama.

## Uso de IA en el desarrollo

Este proyecto se desarrolló con la asistencia de [Claude](https://claude.com/claude-code)
(Anthropic). Cada cambio se explicó, se revisó y se aprobó antes de hacer commit, y las
decisiones de diseño, el alcance y el orden del trabajo las tomó la autora del proyecto.
