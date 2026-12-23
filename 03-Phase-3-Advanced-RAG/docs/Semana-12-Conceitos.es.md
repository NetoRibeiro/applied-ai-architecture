# Semana 12 — Vector Databases: Qdrant, pgvector y Metadata Filtering

**Fase 3: Advanced RAG, Search y Reranking** · Lectura de conceptos (fin de semana, sin código) · términos técnicos en inglés

## Objetivo

Pasar de un index en memoria a una vector database (base de datos vectorial): collections, payloads (metadata), filtering, upsert y delete. La práctica usa Qdrant en local mode; la lectura cubre `pgvector` en detalle y los criterios para elegir entre las opciones.

## Por qué esto importa para un AI Architect

En una empresa, la búsqueda nunca es solo por similitud: es "los documentos más parecidos **que este usuario puede ver**, **vigentes**, **de su unidad**". El metadata filtering, el access control, el multi-tenancy y el ciclo de vida de los documentos son lo que separa una demo de un sistema de producción, y es donde ocurren los incidentes de fuga de datos en RAG.

## Conceptos

### 1. Lo que una vector database agrega a un index

> **En palabras simples.** Un index vectorial es solo la estructura de búsqueda. Una **vector database** agrega lo que necesita un sistema de verdad: guardar los datos en disco, insertar y borrar sin reconstruir todo, filtrar por atributos (como fecha o cliente), controlar el acceso, hacer backups y crecer en varias máquinas. Es la diferencia entre un motor y un auto.

| Capacidad | Index (FAISS) | Vector database |
|---|---|---|
| ANN search | Sí | Sí |
| Metadata y filtering | No | Sí |
| Insert, update, delete | Limitado | Sí |
| Persistence, replication, backup | No | Sí |
| Access control | No | Sí (o vía la base anfitriona) |
| Hybrid search (dense + sparse) | No | Cada vez más común |

Vocabulario (Qdrant): una **collection** contiene **points**; cada point tiene `id`, `vector` y `payload` (un JSON con metadata). Otros sistemas usan index/namespace, record/document y metadata.

> **En el mundo real.** La propia [documentación de **FAISS**](https://github.com/facebookresearch/faiss/wiki) lo define como una biblioteca, no como una base de datos: no persiste datos por sí mismo, no filtra por metadatos y no atiende a varias aplicaciones a la vez. Productos como **Qdrant**, **Weaviate**, **Milvus** y **Pinecone** surgieron para llenar ese vacío, y bases existentes incorporaron búsqueda vectorial (PostgreSQL con pgvector, Elasticsearch, MongoDB). En 2023, el plugin de retrieval de ChatGPT ya listaba más de una decena de vector databases compatibles.

### 2. Post-filtering, pre-filtering y filtered search

> **En palabras simples.** Casi toda búsqueda real tiene un filtro: solo documentos de este cliente, solo de este año. El **post-filtering** busca primero y filtra después, y puede devolver menos resultados de los pedidos, o ninguno. El **pre-filtering** filtra primero y busca en lo que quedó, lo que se vuelve lento si queda mucho. La **filtered search** aplica el filtro durante la navegación del index y combina las dos ventajas.

- **Post-filtering:** busca los `k` vecinos más cercanos y después descarta los que no pasan el filtro. Si el filtro es selectivo, quedan pocos resultados, o ninguno.
- **Pre-filtering:** filtra primero y hace exact search en lo que quedó. Correcto, pero lento cuando el subconjunto es grande.
- **Filtered (in-graph) search:** el filtro se aplica durante la navegación del graph HNSW. Es lo que hace Qdrant (filterable HNSW) y lo que `pgvector` aproxima con iterative scans.

El problema de fondo: el graph HNSW se construyó sobre todos los puntos. Cuando el filtro elimina la mayoría, el graph "se desconecta" y la búsqueda no llega a los puntos válidos. Los buenos sistemas eligen la estrategia según la **selectivity** del filtro: muy selectivo → exact search en el subconjunto; poco selectivo → HNSW con filtro.

**Regla de seguridad:** los permisos y el tenant isolation tienen que aplicarse **antes o durante** la búsqueda. Usar post-filtering para el access control es una fuga esperando ocurrir, porque cualquier bug en la etapa posterior expone al LLM datos de otro tenant.

> **En el mundo real.** En **pgvector**, hasta la versión 0.7, una consulta con un filtro selectivo sobre un index HNSW podía devolver muchas menos filas que el `LIMIT` pedido: el index traía los vecinos más cercanos y el filtro descartaba casi todos. La [versión 0.8.0](https://github.com/pgvector/pgvector/blob/master/CHANGELOG.md) (2024) introdujo los **iterative index scans**, que siguen recorriendo el index hasta completar la cantidad solicitada. Es un ejemplo concreto de un problema de post-filtering resuelto en la propia base de datos.

### 3. Payload indexes

> **En palabras simples.** Un **payload index** es un índice sobre los atributos que acompañan a cada vector, como `tenant_id` o `fecha`. Funciona como el índice analítico de un libro: sin él, para aplicar un filtro la base tiene que mirar registro por registro. Con él, el filtro se vuelve una consulta directa. Es lo que mantiene rápida la búsqueda filtrada cuando el acervo crece.

Los campos usados en filtros necesitan su propio index (`create_payload_index` en Qdrant; un índice B-tree o GIN en Postgres). Sin eso, cada filtro se vuelve un scan. Es el mismo razonamiento de un `WHERE` en SQL.

> **En el mundo real.** En **Qdrant**, los campos del payload no se indexan automáticamente: hay que crear el index para cada campo usado en filtros (`create_payload_index`). La [documentación](https://qdrant.tech/documentation/manage-data/indexing/) recomienda hacerlo antes de cargar los datos, porque la base usa esos índices para construir un grafo HNSW que siga siendo navegable con filtros. Olvidar este paso es una causa frecuente de búsquedas filtradas lentas en colecciones grandes.

### 4. pgvector

> **En palabras simples.** **pgvector** es una extensión que le enseña a PostgreSQL a guardar vectores y a buscar por cercanía. La ventaja es no necesitar otro sistema: los vectores quedan en la misma tabla que los demás datos, con las mismas transacciones, permisos y backups, y los filtros son SQL común. Para muchas empresas que ya usan PostgreSQL, es el camino más corto.

Una extension de PostgreSQL que agrega el tipo `vector` y ANN indexes.

```sql
CREATE EXTENSION vector;
CREATE TABLE documents (
  id bigserial PRIMARY KEY,
  content text, area text, year int, tenant_id int,
  embedding vector(384)
);
CREATE INDEX ON documents USING hnsw (embedding vector_cosine_ops)
  WITH (m = 16, ef_construction = 64);
CREATE INDEX ON documents (tenant_id, area);

SET hnsw.ef_search = 100;
SELECT id, content, 1 - (embedding <=> $1) AS similarity
FROM documents
WHERE tenant_id = 42 AND area = 'ti' AND year >= 2024
ORDER BY embedding <=> $1
LIMIT 5;
```

Operators: `<=>` cosine distance, `<#>` negative inner product, `<->` L2 distance. El operator class del index (`vector_cosine_ops`, `vector_ip_ops`, `vector_l2_ops`) tiene que coincidir con el operator de la query; si no, el planner ignora el index y hace un sequential scan sin avisar. Usa `EXPLAIN ANALYZE` para comprobarlo.

Otros puntos:

- `hnsw` (mejor recall/latencia, más memoria y build más lento) vs. `ivfflat` (build rápido, exige datos para entrenar las lists; `ivfflat.probes` controla el recall).
- `halfvec` (float16) y binary quantization para reducir la memoria.
- Iterative index scans (`hnsw.iterative_scan`) para filtros selectivos.
- La **Row-Level Security (RLS)** de Postgres aplica el multi-tenancy en la propia base: la policy filtra las filas antes de cualquier query. Es una de las mayores ventajas de mantener los vectores en Postgres.
- JOINs y transacciones ACID con el resto de los datos de la aplicación.

> **En el mundo real.** [pgvector](https://github.com/pgvector/pgvector) incorporó el index HNSW en la versión 0.5.0 (agosto de 2023) y lo ofrecen los principales servicios administrados de PostgreSQL, como Amazon RDS, Google Cloud SQL, Azure y Supabase. Un límite real que orienta la elección del embedding model: el tipo `vector` solo se puede indexar hasta **2.000 dimensiones**, así que un embedding de 3.072 dimensiones hay que reducirlo o guardarlo con el tipo `halfvec`.

### 5. Cómo elegir

> **En palabras simples.** La elección de dónde guardar los vectores depende más de la operación que del algoritmo. Preguntas que deciden: cuántos vectores, cuántas búsquedas por segundo, qué tan selectivos son los filtros, quién va a operar el sistema y qué usa ya la empresa. Una base que el equipo ya domina suele valer más que una especializada que nadie sabe mantener.

| Criterio | pgvector | Dedicated (Qdrant, Milvus, Weaviate) | Managed (Pinecone y similares) |
|---|---|---|---|
| Ya usas Postgres | Gran ventaja: JOINs, transacciones, RLS, un solo backup | Un sistema más para operar | Un proveedor más |
| Escala | Cómodo hasta decenas de millones | Cientos de millones o más; sharding nativo | Elástica |
| Filtros complejos | SQL completo | Buenos, API propia | Buenos |
| Hybrid search | Vía full-text search de Postgres + fusión manual | Nativo en varios | Nativo |
| Operación | Tu equipo de bases de datos ya sabe | Exige conocimiento nuevo | Tercerizada |
| Datos sensibles | Se quedan en tu entorno | Se quedan en tu entorno (self-hosted) | Salen de tu entorno |

Regla práctica: empieza con el Postgres que ya tienes; migra cuando una **medición** (no una suposición) muestre que no alcanza. Esta decisión será el tema de tu primer ADR, en la Semana 31.

> **En el mundo real.** **Instacart** contó en su [blog de ingeniería](https://company.instacart.com/tech-innovation/how-instacart-built-a-modern-search-infrastructure-on-postgres) la migración de su búsqueda semántica, antes apoyada en un servicio aparte basado en FAISS, a **pgvector** dentro del PostgreSQL que ya servía la búsqueda textual. La motivación declarada fue operativa: un único sistema, con los atributos de los productos y los vectores en el mismo lugar, simplificó los filtros y la actualización de los datos. Es la decisión típica de quien prioriza la simplicidad operativa.

### 6. Multi-tenancy

> **En palabras simples.** **Multi-tenancy** es atender a varios clientes en el mismo sistema garantizando que uno nunca vea los datos del otro. En la búsqueda vectorial hay dos caminos: una colección separada por cliente, o una colección única en la que cada registro lleva la etiqueta del cliente y cada consulta filtra por ella. El primero aísla más; el segundo escala mejor para miles de clientes pequeños.

Tres patrones: una collection por tenant (aislamiento fuerte; caro con miles de tenants), partition/namespace por tenant, o un campo `tenant_id` con filtro obligatorio e index. En el tercero, la obligatoriedad del filtro debe garantizarla la capa de acceso (o la RLS), nunca la buena voluntad de quien escribe la query.

> **En el mundo real.** La [documentación de **Qdrant**](https://qdrant.tech/documentation/manage-data/multitenancy/) recomienda, en la mayoría de los casos, una única colección con particionado por payload, marcando el campo del cliente como `is_tenant`, en lugar de miles de colecciones, que consumen recursos fijos cada una. **Pinecone** ofrece el concepto de **namespaces** con la misma finalidad. En ambos, la regla de seguridad es la misma: el filtro de tenant lo aplica el servidor de la aplicación, nunca se deja en manos del LLM ni del usuario.

### 7. Data lifecycle

> **En palabras simples.** Los datos de una vector database envejecen: los documentos se crean, se modifican y se borran, y los vectores tienen que acompañarlos. Hay un punto más serio: los vectores de modelos distintos no son comparables. Cambiar de embedding model obliga a recalcular el acervo entero. Por eso se registra, junto a cada vector, qué modelo lo generó.

Los documentos cambian. El ingestion pipeline necesita:

- **Stable IDs** derivados de la fuente (p. ej., un hash de `doc_id + chunk_index`), para que el upsert sea **idempotent**: reprocesar no duplica.
- **Delete** propagado cuando el documento desaparece de la fuente o pierde vigencia.
- Campos de **version** y **valid_from / valid_to**.
- Registro de la **embedding model version** en cada point. Una migración de modelo se hace en una collection nueva, con un cambio atómico de alias al final (blue/green), nunca mezclando vectores.

Un RAG que responde con la política del año pasado es peor que no tener RAG.

> **En el mundo real.** En enero de 2024, OpenAI dio de baja sus embedding models de primera generación (como los de las familias `text-search` y `text-similarity`), según anunció en su [página de deprecations](https://developers.openai.com/api/docs/deprecations). Quien tenía índices construidos con ellos tuvo que generar todos los embeddings otra vez con un modelo más reciente, porque los vectores antiguos dejaron de poder compararse con consultas nuevas. Tener un proceso de reindexación listo es parte del proyecto, no un extra.

### 8. Consistencia y operación

> **En palabras simples.** Operar una vector database implica lo mismo que cualquier base de datos: ¿los datos grabados aparecen ya en la búsqueda siguiente? ¿Qué pasa si se cae una máquina? ¿Cuánto tarda restaurar un backup? Y tiene particularidades: borrar un vector de un grafo HNSW normalmente solo lo marca como eliminado, y el espacio se recupera en una reorganización posterior.

Muchas vector databases indexan de forma asíncrona: un point recién insertado puede tardar en aparecer en las búsquedas. Verifica el modelo de consistencia antes de prometer "búsqueda en tiempo real". Monitorea: el tamaño del index en RAM, la latencia p95, el recall en un conjunto de queries de control y el retraso de indexación.

> **En el mundo real.** En **Lucene**, la base de Elasticsearch y OpenSearch, cada segmento del index tiene su propio grafo HNSW, y los documentos borrados quedan solo marcados hasta que los segmentos se fusionan (*merge*), cuando se reconstruye el grafo. Por eso los índices con muchas actualizaciones pueden volverse más lentos y ocupar más memoria de lo esperado, y la propia documentación de Elasticsearch discute el costo de los merges en índices vectoriales.

## Errores comunes

- Post-filtering para el control de acceso.
- Filtrar por un campo sin payload index.
- Un operator class del index distinto del operator de la query en pgvector.
- IDs aleatorios en cada ingesta, que generan duplicados.
- No propagar los deletes de la fuente.
- Reindexar con un embedding model nuevo en la misma collection.

## Lecturas y videos (fin de semana)

- README del repositorio `pgvector` (entero: types, operators, HNSW, IVFFlat, filtering, iterative scans).
- Documentación de Qdrant: *Concepts* → *Collections*, *Points*, *Payload*, *Filtering*, *Indexing*; y el artículo *Filtrable HNSW*.
- Documentación de PostgreSQL: *Row Security Policies*.
- Opcional: *ANN-Benchmarks* (sitio) para ver cómo se reportan los tradeoffs recall × queries per second.
- Opcional: documentación de multi-tenancy de Qdrant o de Weaviate.

## Preguntas de autoevaluación

1. ¿Por qué el post-filtering es inaceptable para el access control?
2. ¿Qué hace el operator `<=>` en pgvector y qué pasa si el operator class del index es otro?
3. Tu empresa ya usa PostgreSQL y tiene 2 millones de documentos. ¿Qué opción propones y por qué?
4. ¿Cómo garantizas que un documento eliminado en la fuente desaparezca de las respuestas del RAG?
5. ¿Qué hace que un upsert sea idempotent?
6. ¿Cómo migras de un embedding model a otro sin downtime?

## Preguntas del entrevistador

1. En una aplicación RAG multi-tenant, cada cliente solo puede acceder a sus propios documentos en la búsqueda semántica. Si aplicas el filtro de `tenant_id` solo después de la búsqueda vectorial (post-filtering), ¿qué puede salir mal con el `top_k` y con la seguridad, y cómo resuelve el problema el pre-filtering o el filtered HNSW?

## Entregable de la semana

Notebook resuelto y una decision table completada para un escenario real tuyo (o hipotético) en `docs/`.

---

## Práctica de la semana (lunes a viernes, Colab)

| Notebook | Abrir |
|---|---|
| Ejercicios | [![Abrir en Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/03-Phase-3-Advanced-RAG/notebooks/semana_12_exercicio.es.ipynb) · [`semana_12_exercicio.es.ipynb`](../notebooks/semana_12_exercicio.es.ipynb) |
| Solucionario | [![Abrir en Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/NetoRibeiro/applied-ai-architecture/blob/main/03-Phase-3-Advanced-RAG/notebooks/semana_12_gabarito.es.ipynb) · [`semana_12_gabarito.es.ipynb`](../notebooks/semana_12_gabarito.es.ipynb) |

[← Semana 11](/03-Phase-3-Advanced-RAG/docs/Semana-11-Conceitos.es.md) · [Plan de estudio](/PLANO_DE_ESTUDO.es.md) · [Semana 13 →](/03-Phase-3-Advanced-RAG/docs/Semana-13-Conceitos.es.md)
