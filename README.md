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

Todas las dependencias están fijadas a una versión exacta (sin `^`) para que la instalación sea
reproducible.

## Requisitos previos

- **Node.js 26 o superior** y npm. El archivo `.nvmrc` indica la versión (`nvm use` si usas nvm).
- **Credenciales de Imagga.** Crea una cuenta gratuita en [imagga.com](https://imagga.com) y
  copia la *API Key* y el *API Secret* de tu panel. El plan gratuito permite unas **100 llamadas
  al mes**, así que conviene no abusar de las pruebas manuales.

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

## Variables de entorno

Se configuran en `backend/.env` (este archivo está en `.gitignore` y **nunca debe subirse al
repositorio**). `backend/.env.example` sirve de plantilla.

| Variable | Obligatoria | Por defecto | Descripción |
| --- | --- | --- | --- |
| `IMAGGA_API_KEY` | Sí | – | API Key de Imagga. |
| `IMAGGA_API_SECRET` | Sí | – | API Secret de Imagga. |
| `IMAGGA_LANGUAGE` | No | `en` | Idioma de las etiquetas (por ejemplo `es`). |
| `IMAGGA_TAG_LIMIT` | No | `10` | Máximo de etiquetas por imagen. |
| `PORT` | No | `3000` | Puerto en el que escucha la API. |
| `MAX_UPLOAD_SIZE_MB` | No | `5` | Tamaño máximo de la imagen, en MB. |

Si falta alguna variable obligatoria, o una numérica no es un entero positivo, el servidor no
arranca y muestra un mensaje explicativo.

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
| `504` | El servicio de IA no respondió a tiempo (15 segundos). |
| `500` | Error inesperado del servidor (el detalle solo se registra en el log, no se envía). |

### `GET /api/health`

Devuelve `{"status":"ok"}`. Sirve para comprobar que el servidor está en marcha.

### Formatos admitidos

Solo **JPEG y PNG**, comprobados por el contenido real del archivo y no por su extensión. Imagga
no procesó GIF ni WebP en las pruebas, por lo que se rechazan con un `415`.

## Pruebas

```bash
cd backend && npm test      # 34 pruebas
cd frontend && npm test     # 66 pruebas
cd frontend && npm run lint
```

Las pruebas **no llaman a Imagga ni consumen tu cuota**: el servicio externo se sustituye por
dobles de prueba.

## Estructura del proyecto

```
image-analyzer/
├── backend/
│   └── src/
│       ├── analyzers/    Integración con Imagga (cliente HTTP, errores y timeout)
│       ├── errors/       AppError: errores con código HTTP y mensaje seguro
│       ├── middleware/   Subida de archivos (límite de tamaño) y manejo central de errores
│       ├── routes/       Endpoint POST /api/analyze
│       ├── types/        Contrato de la respuesta y de los analizadores
│       └── utils/        Detección del formato de imagen por su firma
└── frontend/
    └── src/
        ├── api/          Llamada al backend y traducción de errores para el usuario
        ├── components/   ImageUploader, AnalyzeButton y ResultsPanel (con su CSS y pruebas)
        ├── types/        Contrato de la respuesta del backend
        └── utils/        Validación de la imagen en el cliente
```

## Decisiones de diseño

- **El servicio de IA está detrás de una interfaz** (`ImageAnalyzer`). Cambiar de proveedor
  implica escribir otro analizador, sin tocar la ruta ni el resto de la aplicación.
- **Las imágenes no se guardan en disco.** Se mantienen en memoria el tiempo justo para enviarlas
  a Imagga.
- **Los errores del servidor no filtran detalles internos.** El mensaje que llega al cliente es
  seguro, y la causa real se registra solo en el log del servidor.
- **La validación se hace en ambos lados.** El frontend valida formato y tamaño para ahorrar
  esperas al usuario, y el backend vuelve a validar porque no puede fiarse del cliente.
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
