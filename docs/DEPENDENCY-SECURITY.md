# Correções de segurança das dependências

Verificação em 25/10/2026: **`npm audit` retorna zero vulnerabilidades** após instalação limpa com `npm ci`. O Expo permanece no SDK 57.

## Origem dos seis alertas altos

Os alertas estavam relacionados a duas falhas e aos pacotes que as herdavam (`@expo/cli`, `@expo/code-signing-certificates`, `expo` e `@react-native-community/datetimepicker`). As correções estão declaradas em `overrides` no `package.json` e registradas no `package-lock.json`.

### Zod — GHSA-mrhx-c7xc-m3w5

- O Zod usado pelo Expo CLI foi atualizado de `3.25.76` para **`4.6.7`** por override restrito a `@expo/cli`.
- A versão corrigida rejeita coleções que ultrapassam limites superiores configurados antes de validar seus elementos. Coleções sem limite continuam exigindo limites definidos pelo consumidor.
- A compatibilidade foi verificada nos schemas reais de plugins, comandos e resultados do DevTools do Expo.
- Referência: [aviso de segurança](https://github.com/advisories/GHSA-mrhx-c7xc-m3w5).

### node-forge — CVE-2026-85393 / GHSA-86w9-cpqp-85rv

Na data da correção, o npm publica apenas até `1.4.0`, vulnerável. Foi adotada temporariamente a correção proposta na [PR #1152 do projeto original](https://github.com/digitalbazaar/forge/pull/1152), **ainda não incorporada pelos mantenedores nem lançada como release estável**.

- Commit fixado: `ceba34402e329f0365134f23fe19898756527d65`.
- Origem: `https://codeload.github.com/digitalbazaar/forge/tar.gz/ceba34402e329f0365134f23fe19898756527d65`.
- O pacote dessa revisão se identifica como `1.4.1-0`. O lockfile registra a URL imutável e a integridade SHA-512 do arquivo.
- O diff completo em relação à `1.4.0` foi conferido: a única alteração de código executável está em `lib/rsa.js`; os demais ajustes são versão, changelog e teste upstream.
- A correção exige que a sequência ASN.1 `DigestAlgorithm` contenha somente o identificador do algoritmo e o parâmetro NULL opcional. Elementos extras passam a ser rejeitados, corrigindo a aceitação de estruturas malformadas na verificação RSA PKCS#1 v1.5.
- O override cobre os dois consumidores: Expo CLI e a biblioteca de certificados Expo.
- Referência: [aviso de segurança](https://github.com/advisories/GHSA-86w9-cpqp-85rv).

## Testes de regressão e compatibilidade

`tests/tooling/dependencySecurity.test.cjs` resolve as bibliotecas realmente usadas pelo Expo e cobre:

1. Rejeição de elementos ASN.1 extras, com e sem NULL, usando chave RSA de expoente 3 e padding válido.
2. Aceitação de assinaturas válidas, rejeição de mensagem alterada e interoperabilidade com `node:crypto`.
3. Geração e validação de certificado, CSR e assinatura pelos utilitários reais do Expo.
4. Interrupção da validação de array acima do limite sem percorrer os elementos.
5. Compatibilidade dos schemas reais de DevTools com entradas válidas e inválidas.

Antes das alterações, os testes 1 e 4 falharam, reproduzindo os comportamentos vulneráveis; após as correções, os cinco passaram.

```bash
npm ci
npm run audit
npm run check
npx expo-doctor
```

Resultados: **64 testes aprovados** (53 de domínio/infraestrutura, 6 de servidor, 5 de dependências), tipagem aprovada, Expo Doctor **21/21**, configuração nativa por introspecção e bundles Android/web gerados com sucesso.

## Manutenção dos overrides

Quando houver uma release estável do `node-forge` que inclua a correção, substituir a URL fixada pela versão corrigida. Quando o Expo CLI adotar uma versão corrigida do Zod, remover o override específico. Em ambos os casos, atualizar o lockfile e executar os comandos acima; manter os testes de regressão para detectar reinstalação de implementações vulneráveis.
