## Etapa 1: Criar e listar com validação

Você tem 1 hora para fazer as 3 etapas, na ordem. Cada etapa só aceita mudanças
nos arquivos listados nela. Um envio que toque outro arquivo é recusado. Depois
de cada push, use "Enviar etapa N" na plataforma.

Os valores desta variante também estão em `skillproof.config.json`. Leia-os de
lá (`loadConfig()` em `src/config.ts`), não os fixe no código: os testes geram
salas, pessoas e datas novas a cada execução.

O servidor (`src/server.ts`) já trata as rotas e transforma erros em resposta:
lance `ApiError(status, código, detalhes)` de `src/errors.ts` e ele devolve
`status` com `{"error": código, ...detalhes}`. Guarde os dados no `store` de
`src/store.ts`. Datas são ISO 8601 em UTC, como `2027-03-04T09:00:00Z`.

### O que fazer nesta etapa

`POST /reservations` com `{"roomId", "guest", "start", "end"}` cria a reserva e
responde `201` com `{"id", "roomId", "guest", "start", "end"}`.
`GET /reservations` lista todas, e `GET /reservations?roomId=...` só as da sala,
sempre em `{"reservations": [...]}` ordenadas por `start`.

Valide em `src/validation.ts` e implemente as operações em `src/reservations.ts`.
Um pedido inválido responde `400` com `{"error": "VALIDATION_ERROR", "field"}`,
em que `field` é o campo com problema:

- `roomId` e `guest` precisam ser textos não vazios; `start` e `end`, datas
  válidas, com `end` depois de `start` (senão, `field` = `end`).
- Início e fim caem em múltiplos de **{{slotMinutes}}** minutos.
- A duração é de no máximo **{{maxDurationMinutes}}** minutos (`field` = `end`).
- A reserva fica entre **{{openHour}}h** e **{{closeHour}}h** UTC: início antes
  da abertura tem `field` = `start`; fim depois do fechamento, `field` = `end`.
- Uma sala que não existe responde `404` com `{"error": "ROOM_NOT_FOUND"}`.

Arquivos permitidos: `src/validation.ts`, `src/reservations.ts`, `tests/mine.*.test.ts`

### Como rodar

```bash
npm start      # API em http://localhost:8000 (Node 22.6 ou mais novo)
npm test       # seus testes em tests/mine.*.test.ts

docker build -f Dockerfile.app -t reservas .
docker run --rm -p 8000:8000 reservas
```

Antes de usar a API localmente, cadastre salas:
`POST /reset` com `{"rooms": [{"id": "sala-1", "name": "Sala 1"}]}`.
