# Especificación de Seguridad Firestore (`security_spec.md`)

## 1. Invariantes de Datos (Data Invariants)
1. **Aislamiento de PII (`users/{userId}`)**: Ningún usuario autenticado puede leer, listar, crear o modificar el perfil de otro usuario (`userId != request.auth.uid`). Se prohíben lecturas globales (`list` sobre `users`).
2. **Propiedad e Integridad del Padre (`users/{userId}/attempts/{attemptId}`)**: Un intento de examen no puede existir sin un documento padre `users/{userId}` válido (`exists(...)`), y `userId` en el documento debe coincidir estrictamente con `userId` de la ruta y `request.auth.uid`.
3. **Inmutabilidad de Historial**: Los intentos registrados son inmutables (`allow update: if false`), evitando alteraciones posteriores de puntajes o respuestas.
4. **Integridad Temporal y de Esquema**: Todo `createdAt` y `updatedAt` debe coincidir con `request.time`. Ningún campo fuera del esquema permitido ("shadow fields") es aceptado. Todos los strings e identificadores tienen límites estrictos de longitud y formato.
5. **Verificación de Correo**: Toda operación de escritura exige `request.auth.token.email_verified == true`.

## 2. "Dirty Dozen" — 12 Cargas Maliciosas que Deben Ser Rechazadas (`PERMISSION_DENIED`)
1. **Lectura de perfil ajeno**: Usuario B intenta `get(/users/userA)`.
2. **Listado masivo de usuarios**: Usuario autenticado intenta `list(/users)`.
3. **Suplantación de identidad al crear perfil**: Usuario A intenta `create(/users/userB)` con `uid: "userB"`.
4. **Inyección de campo fantasma en perfil**: Usuario A envía `{ uid, displayName, email, createdAt, updatedAt, role: "admin" }`.
5. **Falsificación de timestamp en perfil**: Usuario A envía `createdAt` distinto de `request.time`.
6. **Correo no verificado**: Usuario con `email_verified: false` intenta crear perfil o intento.
7. **Intento huérfano**: Usuario A intenta crear intento sin que exista `/users/userA`.
8. **Intento en subcolección ajena**: Usuario A intenta crear `/users/userB/attempts/att1` con `userId: "userA"`.
9. **ID poisoning en `attemptId`**: Usuario A intenta crear `/users/userA/attempts/` con ID de 500 caracteres o caracteres inválidos (`../../hack`).
10. **Alteración de puntaje (Update)**: Usuario A intenta `update` sobre `/users/userA/attempts/att1` para subir `puntajeObtenido` de 80 a 200.
11. **Desbordamiento de arreglo `marcadas`**: Usuario A envía `marcadas` con más de 100 elementos o con un elemento numérico `[123]`.
12. **Exceso de longitud en `cuadernilloTitulo`**: Usuario A envía un título de 5,000 caracteres ("Denial of Wallet").
