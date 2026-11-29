import { economia } from './economia.js'

const cfg = economia.nivel

// ======================
// ROLES POR NIVEL
// ======================
const rolesByLevel = [
  { level: 1, role: 'Novato' },
  { level: 3, role: 'Aprendiz' },
  { level: 6, role: 'Explorador' },
  { level: 10, role: 'Experto' },
  { level: 15, role: 'Veterano' },
  { level: 20, role: 'Maestro' },
  { level: 30, role: 'Leyenda' }
]

// ======================
// EXP NECESARIA PARA PASAR DEL NIVEL `level` AL SIGUIENTE
// ======================
// Nivel 1 → 180 XP, nivel 5 → 900, nivel 10 → 3150, nivel 20 → 12150
export function getNeedExp(level) {
  return cfg.base + cfg.factor * level ** 2
}

export function getRole(level) {
  return rolesByLevel.filter(r => level >= r.level).pop()?.role ?? 'Novato'
}

// ======================
// AÑADIR EXP
// ======================
// La exp que sobra pasa al siguiente nivel y puede subir varios niveles de una.
// Cada nivel que se sube da monedas y diamantes (se suman aquí mismo).
export function addExp(user, amount = 0) {
  user.exp += amount

  let niveles = 0, monedas = 0, diamantes = 0
  while (user.exp >= getNeedExp(user.level)) {
    user.exp -= getNeedExp(user.level)
    user.level++
    niveles++
    monedas += cfg.monedasPorNivel * user.level
    diamantes += user.level % 5 === 0 ? cfg.diamantesCada5 : cfg.diamantes
  }

  if (!niveles) return null

  user.coins += monedas
  user.diamonds += diamantes

  const newRole = getRole(user.level)
  const roleChanged = user.role !== newRole
  user.role = newRole

  return {
    levelUp: true,
    niveles,
    monedas,
    diamantes,
    role: roleChanged ? newRole : null
  }
}
