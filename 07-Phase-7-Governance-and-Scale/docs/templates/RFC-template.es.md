# RFC: [Título]

- **Autor:** [nombre]
- **Status:** borrador | en revisión | aprobado | rechazado | reemplazado
- **Creado el:** AAAA-MM-DD
- **Plazo para comentarios:** AAAA-MM-DD
- **Revisores:** [nombres o roles]

## Resumen

[De tres a cinco frases: qué se propone y por qué. Quien lea solo esta sección debe entender la propuesta.]

## Motivación

[El problema actual, con evidencia: incidentes, costo, tiempo perdido, decisiones inconsistentes. Por qué ahora.]

## Objetivos

- [resultado medible 1]
- [resultado medible 2]

## No objetivos

- [lo que esta propuesta deliberadamente no resuelve]

## Propuesta

[El diseño con suficiente detalle para ser criticado: componentes, flujos, interfaces, estándares, responsabilidades. Los diagramas ayudan.]

## Alternativas consideradas

| Alternativa | Ventajas | Desventajas | Por qué no |
|---|---|---|---|
| No hacer nada | | | |
| [alternativa] | | | |

## Riesgos y mitigación

| Riesgo | Probabilidad | Impacto | Mitigación |
|---|---|---|---|
| | | | |

## Plan de implementación

1. [fase 1, con criterio de salida]
2. [fase 2]

**Plan de reversión:** [cómo volver atrás].

## Métricas de éxito

[Cómo sabremos, a los 3 y a los 6 meses, que funcionó.]

## Preguntas abiertas

- [...]

---

### Ejemplo de uso: "Cómo estandarizaremos los A/B tests"

Secciones que este RFC específico debe cubrir en la Propuesta: unidad de aleatorización por tipo de producto (usuario, cluster, switchback); métrica primaria (OEC) y guardrail metrics; cálculo del tamaño de muestra y duración mínima; verificaciones obligatorias antes del análisis (SRM, test A/A); regla de decisión y tratamiento de comparaciones múltiples; formato del informe; quién aprueba el lanzamiento.
