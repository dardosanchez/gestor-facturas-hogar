# gestor-facturas-hogar

Sistema web full-stack autoalojado (*self-hosted*) para gestionar los servicios y pagos mensuales del hogar, normalizar facturas y comprobantes en PDF (con generación automática de un archivo unificado **Frente y Dorso** listo para imprimir) y visualizar estadísticas claras de gastos.

Diseñado especialmente para correr en un **servidor local intermitente** (sin tareas cron nocturnas; los períodos mensuales se generan bajo demanda) y ofrecer una interfaz accesible pensada para personas adultas mayores.

## Características principales

- **Dos modos en una sola aplicación:**
  - **Modo Consulta (público en red local):** tipografía grande, alto contraste, tarjetas claras con estado visual explícito (`Pagado`, `Pendiente`, `No corresponde este mes`), estadísticas simples y botones grandes para ver factura, ver comprobante o imprimir Frente y Dorso.
  - **Modo Administrador (protegido con JWT):** alta/edición/baja lógica de servicios, subida de facturas y comprobantes por *Drag & Drop*, accesos rápidos al portal de pago y copia de código de pago, y edición manual de datos.
- **Normalización y fusión de PDFs (Apache PDFBox):**
  - Convierte automáticamente imágenes (`.jpg`, `.jpeg`, `.png`, `.webp`) en hojas PDF tamaño A4 centradas.
  - Genera automáticamente `{Servicio}_FrenteYDorso.pdf` combinando factura + comprobante cuando ambos archivos están cargados.
- **Extracción opcional con IA (Spring AI + Gemini 2.5 Flash):**
  - Al subir una factura, extrae monto, fecha de vencimiento y detalle de consumo (tanto desde PDF con texto como desde PDFs escaneados o imágenes).
  - Totalmente tolerante a fallos: si no se configura `GEMINI_API_KEY` o no hay conexión, el archivo se guarda normalmente.
- **Estadísticas y evolución de 6 meses:**
  - Progreso mensual de pagos, total pagado vs. pendiente, servicio más caro, mayor aumento respecto al período anterior y gráfico de barras filtrable por servicio.

## Stack tecnológico

- **Backend:** Java 21, Spring Boot 3.4, Spring Security (JWT), Spring Data JPA, Spring AI (Google GenAI), Apache PDFBox 3.0.3
- **Base de datos:** MySQL 8.0
- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS, Lucide Icons, Recharts
- **Infraestructura:** Docker, Docker Compose y Nginx (reverse proxy `/api` + `client_max_body_size 20M`)

## Estructura del proyecto

```text
gestor-facturas-hogar/
├── backend/                # API REST Spring Boot + procesamiento PDF + Spring AI
├── frontend/               # SPA React + TypeScript + configuración Nginx
├── data/
│   ├── mysql/              # Datos persistentes de MySQL (ignorado por Git)
│   └── storage/            # PDFs organizados por {anio}/{mes}/ (ignorado por Git)
├── docker-compose.yml      # Orquestación de mysql-db, backend y frontend
├── .env.example            # Plantilla de variables de entorno
├── SPEC.md                 # Especificación técnica detallada
└── README.md
```

## Configuración e instalación con Docker

1. Clonar el repositorio en el servidor:

   ```bash
   git clone https://github.com/dardosanchez/gestor-facturas-hogar.git
   cd gestor-facturas-hogar
   ```

2. Crear el archivo `.env` a partir de la plantilla y completar tus credenciales (nunca subir `.env` al repositorio):

   ```bash
   cp .env.example .env
   ```

   Editá `.env` con claves seguras para `MYSQL_PASSWORD`, `MYSQL_ROOT_PASSWORD`, `ADMIN_PASSWORD` y `JWT_SECRET` (mínimo 32 caracteres). Si querés habilitar la lectura automática con IA, completá `GEMINI_API_KEY`.

3. Levantar los contenedores:

   ```bash
   docker compose up -d --build
   ```

4. Acceder desde cualquier dispositivo en tu red local:

   ```text
   http://<IP-DEL-SERVIDOR>:8085
   ```

## Actualización en el servidor

```bash
git pull
docker compose up -d --build
```

## Desarrollo local (sin Docker)

- **Backend:** requiere Java 21+, Maven 3.9+ y MySQL 8.0, con las variables de entorno configuradas:
  ```bash
  cd backend
  mvn clean package
  ```
- **Frontend:** requiere Node 20+:
  ```bash
  cd frontend
  npm install
  npm run dev
  ```
