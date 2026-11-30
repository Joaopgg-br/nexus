# Nexus

Plataforma web e Android de aprendizado em TI. O curso inicial de cibersegurança reúne cinco capítulos, sete práticas guiadas, avaliação e histórico individual com Supabase.

## Executar

Use Node.js 22 ou superior e npm.

```sh
npm ci
npm start
```

Abra `http://localhost:4200`. Confira as configurações públicas do Supabase em `src/environments/environment.ts` e `environment.prod.ts`. As políticas de acesso estão em `supabase/migrations/20260901_create_historico.sql`.

```sh
npm run build
npm run test:learning
```

O build de produção fica em `www/`.

## Curso completo

Em **Cibersegurança → Acessar curso completo**, simule a aquisição para liberar os cinco módulos. Cada módulo tem uma videoaula demonstrativa com conteúdo escrito na tela, material para download, práticas e avaliação. A aprovação em todos os módulos libera um certificado acadêmico.

O PIX demonstrativo não aceita pagamentos. Aquisição, tentativas e XP do curso completo ficam no navegador ou app, separados pela conta autenticada. O ranking inclui colegas fictícios. O armazenamento do progresso passa por `CourseProgressStore`, que pode ser substituído por um serviço de persistência remota.

Para liberar o curso no celular, inicie o PIX simulado e toque em **Ler QR Code com a câmera**. Aponte para o QR exibido em outra tela. Em um só aparelho, use **Copiar código** e **Validar código**. Ao terminar uma videoaula sem pular trechos, a conclusão é salva e os 10 XP entram automaticamente uma vez.

## Deploy e Android

Veja [o guia de deploy e APK](docs/deploy-e-apk.md). O projeto inclui `vercel.json`, plataforma `android/`, configuração do Capacitor e ícones Nexus.

```sh
npm run android:sync
npm run android:open
```

O APK usa os arquivos web empacotados. Ele não depende de um site aberto na Vercel, mas precisa de internet para autenticação e histórico no Supabase. Depois de alterar a interface, sincronize e gere um novo APK.

## Identidade e movimento

- Logo editável: `src/assets/brand/nexus-mark.svg`.
- Ícones fonte PNG 1024: `resources/`.
- Densidades Android e camadas adaptativas: `resources/android/`.
- Tema compartilhado: `src/theme/nexus.scss`.
- Transição das páginas: `src/app/animations/nexus-navigation.ts`.
- A splash e as transições respeitam `prefers-reduced-motion`.

As áreas de leitura permanecem estáticas. A navegação usa animações curtas e os controles têm retorno ao toque. O zoom do navegador permanece disponível.
