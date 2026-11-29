/** Converts machine-readable enum values to human-readable UI text.
 * Keep the original API values unchanged; use this only when rendering them.
 */
const labels: Readonly<Record<string, string>> = {
  API_DIRECTA_SENACE: 'API directa SENACE',
  API_DIRECTA_BCRP: 'API directa BCRP',
  RESPALDO_LOCAL: 'Respaldo local',
  SIN_RESPALDO: 'Sin respaldo',
  NO_VERIFICADA: 'No verificada',
  NO_IMPLEMENTADO: 'No implementado',
  NO_DISPONIBLE: 'No disponible',
  LLAMADAS_LOGICAS: 'Llamadas lógicas',
  CUERPO_COMPLETO: 'Cuerpo completo',
  COBERTURA_NO_VERIFICADA: 'Cobertura no verificada',
  MOTIVO_NO_INFORMADO: 'Motivo no informado',
  MOTIVO_NO_DISPONIBLE: 'Motivo no disponible',
  API_NO_DISPONIBLE: 'API no disponible',
  RESPUESTA_INVALIDA: 'Respuesta inválida',
  CONFIGURACION_AUSENTE: 'Configuración ausente',
  SIN_OBSERVACION: 'Sin observación',
  PERIODO_FUERA_DE_RANGO: 'Período fuera de rango',
  FUERA_DE_RANGO: 'Fuera de rango',
  UTILIZABLES: 'Utilizables',
  NO_INFORMADO: 'No informado',
  NO_INFORMADA: 'No informada',
  NO_VERIFICADO: 'No verificado',
};

export function displayCode(value?: string | null): string {
  if (!value) return 'No disponible';
  const known = labels[value];
  if (known) return known;

  const readable = value.replaceAll('_', ' ').toLocaleLowerCase('es');
  return readable.replace(/^\p{L}/u, letter => letter.toLocaleUpperCase('es'));
}
