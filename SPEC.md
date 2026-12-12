# SPEC.md — Gestor de Facturas y Comprobantes del Hogar

## 1. Visión General y Contexto de Despliegue

Sistema web full-stack autoalojado (self-hosted) para gestionar los servicios y pagos mensuales de un hogar, normalizar facturas y comprobantes en PDF (incluyendo generación automática de un archivo unificado frente/dorso para impresión) y visualizar estadísticas básicas de gastos.

### Restricciones y Características del Entorno

* **Servidor Intermitente:** El sistema correrá en un servidor local Linux que permanece apagado la mayor parte del tiempo y se enciende únicamente cuando se van a cargar facturas o consultar datos. **No utilizar tareas programadas (`@Scheduled`) que dependan de horarios nocturnos.** Toda generación de períodos debe ser bajo demanda (*Lazy Generation*).

* **Almacenamiento Desacoplado:** Los archivos PDF físicos se almacenan en el sistema de archivos del servidor (mapeado mediante volumen Docker), organizados por `anio/mes`. En MySQL se guardan exclusivamente los metadatos, montos, estados y rutas relativas para consultas rápidas y generación de estadísticas.

* **Dos Perfiles de Usuario en una sola SPA:**

  1. **Modo Consulta (Público en red local, sin autenticación):** Diseñado específicamente para una persona adulta mayor (65 años). Interfaz limpia, alto contraste, tipografía grande, sin jerga técnica, con botones explícitos (ícono + texto) y navegación intuitiva tipo carpeta mensual.

  2. **Modo Administrador (Protegido con Spring Security + JWT):** Activado mediante un botón discreto en el encabezado. Permite gestionar el catálogo de servicios, subir facturas/comprobantes por Drag & Drop, editar datos extraídos y consultar estadísticas detalladas.

## 2. Stack Tecnológico

### Backend

* **Lenguaje y Framework:** Java 21, Spring Boot 3.3+, **Spring AI 1.0.x**

* **Dependencias principales:**

  * `spring-boot-starter-web` (API REST + servicio de archivos PDF inline)

  * `spring-boot-starter-data-jpa` + `mysql-connector-j`

  * `spring-boot-starter-security` + `jjwt` (autenticación JWT únicamente para rutas administrativas)

  * `org.apache.pdfbox:pdfbox:3.0.3` (conversión de imágenes a PDF A4, extracción de texto y fusión de PDFs frente/dorso)

  * `org.springframework.ai:spring-ai-starter-model-google-genai` (con `spring-ai-bom` versión `1.0.0` o superior para integración con Gemini)

### Base de Datos

* **Motor:** MySQL 8.0

### Frontend

* **Framework y Build:** React 18+, TypeScript, Vite

* **UI y Estilos:** Tailwind CSS + `shadcn/ui` + `lucide-react`

* **Gráficos:** `recharts` (gráficos de barras simples y responsivos)

### Infraestructura

* **Contenedores:** Docker y `docker-compose.yml` con 3 servicios (`mysql-db`, `backend`, `frontend` servido con Nginx haciendo reverse proxy de `/api` hacia el backend) y volúmenes persistentes locales.

## 3. Estructura de Almacenamiento en Disco

La ruta base en el contenedor backend será `/app/storage` (configurable vía propiedad `app.storage.base-path` y mapeada en Docker a `./data/storage`).

Estructura de carpetas generada automáticamente:

```text
/app/storage/
└── {anio}/                  # Ej: 2026
    └── {mes_2_digitos}/     # Ej: 12
        ├── {ServicioSanitizado}_Factura.pdf
        ├── {ServicioSanitizado}_Comprobante.pdf
        └── {ServicioSanitizado}_FrenteYDorso.pdf
```

*Regla de sanitización de nombres:* Reemplazar espacios por guiones bajos, quitar tildes/caracteres especiales y mantener solo caracteres alfanuméricos y guiones (ej. `"Luz - EPE"` -> `Luz_EPE_Factura.pdf`).

## 4. Modelo de Datos (MySQL)

### Tabla `servicios`

Almacena la configuración maestra de cada servicio o impuesto.

```sql
CREATE TABLE servicios (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,                 -- Ej: "Luz (EPE)", "Seguro Auto (Rivadavia)"
    categoria VARCHAR(50) NOT NULL,               -- Ej: "Servicios", "Vehículo", "Impuestos", "Seguros", "Otros"
    frecuencia ENUM('MENSUAL', 'BIMESTRAL', 'ANUAL', 'UNICA') NOT NULL,
    regla_bimestral ENUM('PARES', 'IMPARES') NULL,-- Obligatorio si frecuencia = BIMESTRAL
    mes_anual INT NULL,                           -- 1 a 12, obligatorio si frecuencia = ANUAL
    url_portal VARCHAR(255) NULL,                 -- Link directo al portal web del servicio
    codigo_pago VARCHAR(100) NULL,                -- Nro. de cliente, partida o código de pago electrónico
    activo BOOLEAN NOT NULL DEFAULT TRUE,
    fecha_alta DATE NOT NULL,
    fecha_baja DATE NULL
);
```

### Tabla `boletas_mensuales`

Almacena cada instancia mensual de pago y sus metadatos para estadísticas.

```sql
CREATE TABLE boletas_mensuales (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    servicio_id BIGINT NOT NULL,
    anio INT NOT NULL,
    mes INT NOT NULL,                             -- 1 a 12
    monto DECIMAL(12, 2) NULL,
    fecha_vencimiento DATE NULL,
    consumo_detalle VARCHAR(100) NULL,            -- Dato opcional extraído por IA (ej: "340 kWh", "45 m3")
    estado ENUM('PENDIENTE', 'PAGADO', 'NO_APLICA') NOT NULL DEFAULT 'PENDIENTE',
    metodo_pago VARCHAR(50) NULL,                 -- Ej: "Mercado Pago", "Personal Pay", "Transferencia"
    fecha_pago DATE NULL,
    archivo_factura VARCHAR(255) NULL,            -- Ruta relativa: "2026/12/Luz_EPE_Factura.pdf"
    archivo_comprobante VARCHAR(255) NULL,        -- Ruta relativa: "2026/12/Luz_EPE_Comprobante.pdf"
    archivo_unificado VARCHAR(255) NULL,          -- Ruta relativa: "2026/12/Luz_EPE_FrenteYDorso.pdf"
    observaciones VARCHAR(255) NULL,
    CONSTRAINT fk_boleta_servicio FOREIGN KEY (servicio_id) REFERENCES servicios(id),
    CONSTRAINT uk_servicio_anio_mes UNIQUE (servicio_id, anio, mes)
);
```

## 5. Reglas de Negocio y Lógica del Backend

### 5.1. Generación Bajo Demanda (Lazy Generation)

Implementar un `PeriodoService.asegurarPeriodo(int anio, int mes)` idempotente:

1. Se ejecuta automáticamente al iniciar la aplicación (`@EventListener(ApplicationReadyEvent.class)`) para el `anio` y `mes` actual del sistema.

2. Se ejecuta también al invocar `GET /api/boletas?anio={anio}&mes={mes}` siempre que el período consultado sea igual o posterior al mes actual (o si no existen registros para ese período y hay servicios activos cuya `fecha_alta` sea anterior o igual al fin de ese mes).

3. Lógica por cada servicio con `activo = true`:

   * Si ya existe registro en `boletas_mensuales` para `(servicio_id, anio, mes)`, no hacer nada.

   * Si `frecuencia == MENSUAL`: crear en estado `PENDIENTE`.

   * Si `frecuencia == BIMESTRAL`: si `regla_bimestral == PARES` y `mes % 2 == 0` -> `PENDIENTE`; si `regla_bimestral == IMPARES` y `mes % 2 != 0` -> `PENDIENTE`; caso contrario -> `NO_APLICA` (de esta forma la vista de consulta muestra explícitamente que ese servicio no corresponde este mes).

   * Si `frecuencia == ANUAL`: si `mes == mes_anual` -> `PENDIENTE`; caso contrario -> `NO_APLICA`.

   * Si `frecuencia == UNICA`: crear en `PENDIENTE` solo en el mes de su `fecha_alta`.

4. **Alta de nuevo servicio:** Al crear un servicio nuevo (`POST /api/servicios`), evaluar inmediatamente si corresponde generarle su boleta para el mes y año actual y crearla.

5. **Baja de servicio:** `PATCH /api/servicios/{id}/estado` realiza baja lógica (`activo = false`, `fecha_baja = LocalDate.now()`). Nunca borrar registros históricos.

### 5.2. Procesamiento y Normalización de Archivos (`PdfProcessingService`)

Al subir una factura o un comprobante (`MultipartFile`):

1. **Validación y Conversión:**

   * Si el archivo es `.pdf`, guardarlo directamente.

   * Si el archivo es imagen (`.jpg`, `.jpeg`, `.png`, `.webp`), usar **Apache PDFBox** para crear un documento PDF tamaño A4 (`PDRectangle.A4`), escalar la imagen manteniendo su proporción para que encaje centrada con márgenes adecuados en la hoja A4 y guardarlo como PDF.

2. **Fusión Automática Frente y Dorso:**

   * Cada vez que se sube o reemplaza `archivo_factura` o `archivo_comprobante`, verificar si ambos archivos existen en disco para esa boleta.

   * Si ambos existen, usar `PDFMergerUtility` de Apache PDFBox para concatenar primero `archivo_factura` y luego `archivo_comprobante` en `{ServicioSanitizado}_FrenteYDorso.pdf`, y guardar su ruta relativa en `boletas_mensuales.archivo_unificado`.

   * Si falta alguno de los dos, `archivo_unificado` permanece `null`.

### 5.3. Extracción de Datos con Spring AI (`GeminiExtractorService`)

Al subir una factura (`POST /api/boletas/{id}/factura`):

1. Configurar `ChatClient` de Spring AI apuntando al modelo `gemini-2.5-flash` en `application.properties`:

   ```properties
   spring.ai.google.genai.api-key=${GEMINI_API_KEY:}
   spring.ai.google.genai.chat.options.model=gemini-2.5-flash
   ```

2. Definir un record Java para Structured Outputs:

   ```java
   public record DatosFacturaDto(BigDecimal monto, LocalDate fechaVencimiento, String consumoDetalle) {}
   ```

3. Extraer el texto plano de las primeras 2 páginas del PDF con `PDFTextStripper` (PDFBox):

   * Si el texto tiene contenido legible (> 50 caracteres), enviarlo en el prompt de `chatClient.prompt().user(...).call().entity(DatosFacturaDto.class)`.

   * Si el PDF es escaneado o era una imagen convertida (sin texto embebido), adjuntar el recurso como `Media` (`MimeTypeUtils.IMAGE_PNG` o `application/pdf`) en el `UserMessage` y mapear igualmente con `.entity(DatosFacturaDto.class)`.

4. Si la extracción es exitosa y los campos de la boleta estaban vacíos, autocompletar `monto`, `fecha_vencimiento` y `consumo_detalle` en la base de datos y devolverlos en la respuesta para que el frontend los muestre inmediatamente.

5. **Tolerancia a fallos:** Si `GEMINI_API_KEY` está vacía, no hay conexión a internet o la llamada falla, capturar la excepción, loguear el aviso y continuar guardando el PDF normalmente sin bloquear la subida.

### 5.4. Cambio Automático de Estado al Pagar

* Al subir un comprobante (`POST /api/boletas/{id}/comprobante`), actualizar automáticamente `estado = PAGADO` y, si `fecha_pago` es `null`, establecer `fecha_pago = LocalDate.now()`.

## 6. Especificación de Endpoints REST

### Endpoints Públicos (Sin JWT — Vista Consulta)

* `GET /api/boletas?anio={anio}&mes={mes}`

  * Ejecuta `asegurarPeriodo(anio, mes)` si corresponde.

  * Devuelve lista de boletas del mes con datos del servicio embebidos, ordenadas por: 1° `PENDIENTE` (ordenadas por `fecha_vencimiento` ascendente), 2° `PAGADO`, 3° `NO_APLICA`.

* `GET /api/boletas/{id}/archivo/{tipo}`

  * `{tipo}` admite: `factura`, `comprobante`, `unificado`.

  * Devuelve el archivo PDF con `Content-Type: application/pdf` y `Content-Disposition: inline; filename="..."` para visualizarse e imprimirse directamente desde el navegador.

* `GET /api/estadisticas?anio={anio}&mes={mes}`

  * Devuelve objeto JSON con métricas del período:

    * `totalMes`: suma de `monto` de todas las boletas del mes.

    * `totalPagado`: suma de `monto` donde `estado == PAGADO`.

    * `totalPendiente`: suma de `monto` donde `estado == PENDIENTE`.

    * `cantidadTotal`: cantidad de boletas aplicables (`estado != NO_APLICA`).

    * `cantidadPagadas`: cantidad donde `estado == PAGADO`.

    * `servicioMasCaro`: `{ nombre, monto, porcentajeDelTotal }` (null si no hay montos).

    * `mayorAumento`: `{ nombre, montoActual, montoAnterior, diferenciaPesos, porcentajeAumento }` comparando cada servicio con monto > 0 en el mes actual contra su última boleta registrada con monto > 0 en meses anteriores (ignorando meses en `NO_APLICA`).

    * `evolucionUltimos6Meses`: lista ordenada cronológicamente de los últimos 6 meses hasta `(anio, mes)` con `{ anio, mes, etiquetaMes, totalMes, porServicio: [{ servicioId, nombre, monto }] }`.

### Endpoints Protegidos (Requieren header `Authorization: Bearer <token>`)

* `POST /api/auth/login` -> Recibe `{ username, password }` (configurados por variables de entorno `ADMIN_USER` y `ADMIN_PASSWORD`), devuelve `{ token }`.

* `GET /api/servicios` -> Lista todos los servicios (activos e inactivos).

* `POST /api/servicios` -> Crea un nuevo servicio y genera su boleta del mes actual si aplica.

* `PUT /api/servicios/{id}` -> Edita datos del servicio (nombre, categoría, frecuencia, URL, código de pago).

* `PATCH /api/servicios/{id}/estado` -> Activa o desactiva (`activo: boolean`) un servicio.

* `POST /api/boletas/{id}/factura` -> `multipart/form-data` (`file`). Guarda/convierte factura, ejecuta extracción con Spring AI y regenera unificado si hay comprobante.

* `POST /api/boletas/{id}/comprobante` -> `multipart/form-data` (`file`). Guarda/convierte comprobante, regenera unificado y marca como `PAGADO`.

* `PATCH /api/boletas/{id}` -> Actualiza manualmente `monto`, `fechaVencimiento`, `estado`, `metodoPago`, `fechaPago`, `consumoDetalle`, `observaciones`.

* `DELETE /api/boletas/{id}/archivo/{tipo}` -> Elimina un archivo cargado por error (`factura` o `comprobante`) y borra también el `unificado`.

## 7. Diseño de Interfaz de Usuario (UI/UX)

### Principios de Accesibilidad y Diseño

* Paleta clara sobre fondo neutro suave (`slate-50`), tarjetas blancas con bordes bien marcados (`border-slate-200`), tipografía base de al menos `16px-18px` para lectura cómoda de una persona mayor.

* Estados codificados por color + ícono + texto explícito (nunca depender solo del color).

### 7.1. Vista Principal (Modo Consulta — Default)

1. **Barra Superior (Header):**

   * Título claro: *"Facturas y Servicios del Hogar"*.

   * Selector de período central grande: botón `← Mes Anterior`, etiqueta destacada **`Diciembre 2026`**, botón `Mes Siguiente →`.

   * Botón discreto a la derecha: `Candado + Administrar` (si no está logueado abre modal de login; si está logueado muestra badge *"Modo Admin Activo"* y botón *"Cerrar Sesión"*).

2. **Bloque de Resumen y Estadísticas Simples (Arriba de las tarjetas):**

   * **Tarjeta Progreso:** *"7 de 8 servicios pagados este mes"* con barra de progreso verde gruesa (si están todos pagos: *"¡Todo al día este mes!"*).

   * **Tarjeta Total del Mes:** Monto total grande + desglose claro (*Pagado: $ X | Falta pagar: $ Y*).

   * **Tarjeta Destacados del Mes:**

     * *Servicio más caro:* Nombre y monto.

     * *Mayor aumento:* Nombre, monto y porcentaje respecto al pago anterior (ej. `+15% vs. mes anterior`).

   * **Sección Colapsable / Pestaña "Ver Gráfico de Gastos":** Gráfico de barras de los últimos 6 meses con selector desplegable *"Todos los servicios"* o filtrar por un servicio puntual (ej. ver evolución de Luz o Seguro).

3. **Listado de Tarjetas de Servicios (Grilla de 1 columna en móvil, 2 columnas amplias en escritorio):**

   * Cada tarjeta muestra:

     * Encabezado: **Nombre del Servicio** (texto grande en negrita) + etiqueta de categoría.

     * Badge de Estado grande:

       * `✅ PAGADO` (fondo verde suave, texto verde oscuro) — muestra: *"Pagado el 10/12 con Mercado Pago"*.

       * `⏳ PENDIENTE DE PAGO` (fondo ámbar/rojo suave, texto oscuro) — muestra: *"Vence el 18/12"*.

       * `➖ NO CORRESPONDE ESTE MES` (fondo gris, tarjeta atenuada).

     * Monto en tamaño grande (ej. **`$ 45.200,00`**) y consumo si existe (`340 kWh`).

     * **Botones de Acción Grandes (con ícono y texto completo):**

       * `📄 Ver Factura` (habilitado si `archivoFactura != null`).

       * `🧾 Ver Comprobante` (habilitado si `archivoComprobante != null`).

       * `🖨️ Imprimir Frente y Dorso` (botón destacado cuando `archivoUnificado != null`, abre el PDF combinado de 2 páginas en una pestaña nueva listo para imprimir).

### 7.2. Controles Extra en Modo Administrador

Cuando el administrador inicia sesión, la misma vista se enriquece sin cambiar de pantalla:

1. **Pestaña superior adicional:** `"Gestionar Servicios"` (abre vista ABM con tabla para agregar nuevo servicio, editar link/código de pago o dar de baja servicios existentes).

2. **En cada tarjeta de boleta:**

   * Accesos rápidos: Botón `🔗 Abrir Portal` (abre `urlPortal` en nueva pestaña) y botón `📋 Copiar Código` (copia `codigoPago` al portapapeles con notificación toast).

   * **Dos zonas de Drag & Drop (o clic para seleccionar archivo):**

     * Zona 1: *"Arrastrar Factura (PDF o Imagen)"* (muestra spinner *"Leyendo datos con IA..."* mientras procesa).

     * Zona 2: *"Arrastrar Comprobante (PDF o Imagen)"*.

   * **Edición rápida inline / modal compacto:** Botón `✏️ Editar datos` para corregir monto, fecha de vencimiento, medio de pago (selector rápido: *Mercado Pago*, *Personal Pay*, *Transferencia*, *Débito*, *Efectivo*) o cambiar estado manualmente.

## 8. Configuración de Docker Compose (`docker-compose.yml`)

Incluir archivo `docker-compose.yml` y `.env.example` con las siguientes variables:

* `MYSQL_DATABASE=gestor_facturas`

* `MYSQL_USER=facturas_user`

* `MYSQL_PASSWORD=facturas_pass`

* `MYSQL_ROOT_PASSWORD=root_pass`

* `ADMIN_USER=admin`

* `ADMIN_PASSWORD=cambiar_esta_clave`

* `JWT_SECRET=clave_secreta_larga_para_firmar_tokens_jwt_256_bits`

* `GEMINI_API_KEY=` (opcional; si se completa habilita extracción automática de montos y vencimientos vía Spring AI)

Volúmenes persistentes obligatorios:

* `./data/mysql:/var/lib/mysql`

* `./data/storage:/app/storage`

Puerto expuesto principal:

* Frontend (Nginx): `8085:80` (para acceder en red local vía `http://<IP-SERVIDOR>:8085`).

## 9. Criterios de Aceptación para la Generación del Código

1. Todo el código del backend debe compilar sin errores con Maven (`mvn clean package`) y Java 21.

2. Todo el código del frontend debe compilar sin errores de TypeScript (`npm run build`).

3. Proveer un `DataInitializer` opcional (solo si la tabla `servicios` está completamente vacía al iniciar por primera vez) o permitir crear servicios fácilmente desde la UI desde el primer segundo.

4. Asegurar configuración CORS y proxy en Nginx (`client_max_body_size 20M;`) para permitir subir facturas y fotos de comprobantes de alta resolución sin errores `413 Request Entity Too Large`.

## 10. Control de Versiones (Git)

El proyecto debe quedar configurado desde el inicio como un repositorio Git limpio y seguro para subir a GitHub/GitLab y desplegar mediante `git pull` en el servidor local:

1. **Inicialización:** Ejecutar `git init` con rama principal `main` y realizar un commit inicial estructurado con todo el código base.

2. **Archivo `.gitignore` obligatorio en la raíz:** Debe excluir estrictamente datos privados, binarios y artefactos de compilación:
   * Variables sensibles: `.env` (manteniendo versionado `.env.example` con valores de ejemplo).
   * Datos persistentes y privados: `data/mysql/**`, `data/storage/**` (excepto `!data/storage/.gitkeep` para conservar la estructura de carpetas vacía).
   * Compilados, dependencias e IDEs: `backend/target/`, `frontend/node_modules/`, `frontend/dist/`, `.idea/`, `.vscode/`, `.DS_Store`, `*.log`.

3. **Documentación (`README.md`):** Incluir un `README.md` claro en la raíz del repositorio con la descripción del proyecto, la estructura de carpetas (`backend/`, `frontend/`, `data/`), los pasos para configurar `.env` (`cp .env.example .env`) y los comandos de despliegue con Docker (`docker compose up -d --build`).