// Executa a lógica real dos componentes sem navegador; serviços externos são simulados.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const { test } = require('node:test');
const ts = require('typescript');
const decodeQr = require('jsqr');
const cache = new Map();
const injections = new Map();
const browserWindow = {};
const browserDocument = {};
const browserNavigator = {};
const decorator = () => () => {};
class EventEmitter { constructor() { this.events = []; } emit(value) { this.events.push(value); } }
class BrowserImage {
  naturalWidth = 640;
  naturalHeight = 480;
  set src(value) { this.onload(); }
}
function load(file) {
  file = path.resolve(__dirname, '..', file);
  if (cache.has(file)) return cache.get(file);
  const module = { exports: {} };
  const requireMock = name => {
    if (name === '@angular/core') return { Component: decorator, NgModule: decorator, Injectable: decorator, Input: decorator, Output: decorator, ViewChild: decorator, EventEmitter, inject: token => injections.get(token) };
    if (name === '@capacitor/core') return { Capacitor: { isNativePlatform: () => false } };
    if (name === '@angular/forms') return { Validators: { required: () => {}, email: () => {}, minLength: () => () => {} } };
    if (name.startsWith('@angular/') || name === '@ionic/angular' || name === 'rxjs') return {};
    if (name === '@supabase/supabase-js') return { createClient: () => ({}) };
    if (name.includes('environments/environment')) return { environment: {} };
    if (name.startsWith('.')) return load(path.resolve(path.dirname(file), name + '.ts'));
    throw new Error('Unexpected dependency: ' + name);
  };
  const code = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, experimentalDecorators: true } }).outputText;
  vm.runInNewContext(code, { module, exports: module.exports, require: requireMock, console, setTimeout, clearTimeout, URL, URLSearchParams, window: browserWindow, document: browserDocument, navigator: browserNavigator, Image: BrowserImage });
  cache.set(file, module.exports);
  return module.exports;
}
const { PRATICAS } = load('src/app/services/praticas.ts');
const { avaliarPratica, PraticaComponent } = load('src/app/components/pratica/pratica.component.ts');
const { Curso } = load('src/app/services/curso.ts');
const { LessonPage } = load('src/app/lesson/lesson.page.ts');
const { QuizPage } = load('src/app/quiz/quiz.page.ts');
const { SupabaseService } = load('src/app/services/supabase.service.ts');
const { courseModules, demoPixCode } = load('src/app/complete-course/course-catalog.ts');
const { CourseProgressStore, courseAwards, courseCompletedAt, moduleCompletedAt } = load('src/app/complete-course/course-progress.ts');
const { gradeAssessment } = load('src/app/services/assessment.ts');
const { courseCertificateDate } = load('src/app/services/course-certificate.ts');
const { capturePasswordRecovery, takeRecoveryTokens } = load('src/app/password-recovery/recovery-link.ts');
const { CompleteCoursePage } = load('src/app/complete-course/complete-course.page.ts');
const { HomePage } = load('src/app/home/home.page.ts');
const { ProfilePage } = load('src/app/profile/profile.page.ts');
const { DashboardPage } = load('src/app/dashboard/dashboard.page.ts');
const { ComingSoonPage } = load('src/app/courses/coming-soon.page.ts');
const { upcomingCourses } = load('src/app/courses/upcoming-courses.ts');
const { defaultProfilePhoto, loadProfilePhoto } = load('src/app/profile/profile-photo.ts');
const { SplashPage, splashDestination } = load('src/app/splash/splash.page.ts');
const { StartupGuard } = load('src/app/services/startup.guard.ts');
const router = () => ({ paths: [], async navigate(path) { this.paths.push(path); return true; } });
const history = indices => indices.map(aula_indice => ({ tipo: 'aula_concluida', curso_id: 1, aula_indice }));
const answer = pratica => ({ escolhas: [...(pratica.corretas ?? [])], ordem: [...(pratica.corretas ?? [])], associacoes: Object.fromEntries((pratica.itens ?? []).map(item => [item.id, item.resposta])) });
const memoryStorage = () => {
  const data = new Map();
  return { getItem: key => data.get(key), setItem: (key, value) => data.set(key, value) };
};
const rightAnswers = module => module.questions.map(question => question.respostaCorreta);
const totalXp = progress => courseAwards(progress).reduce((sum, award) => sum + award.xp, 0);

test('minijogo premia uma única vez e rejeita jogos de outro módulo', () => {
  const storage = memoryStorage();
  const store = new CourseProgressStore(storage, 'minijogos');
  store.changePayment('pending');
  store.confirmPix(demoPixCode);
  const [module] = courseModules;
  const game = PRATICAS[0][0];
  assert.equal(totalXp(store.completeExercise(module, game.id)), 0);
  store.completeLesson(module);
  assert.equal(totalXp(store.completeExercise(module, PRATICAS[1][0].id)), 10);
  assert.equal(totalXp(store.completeExercise(module, game.id)), 35);
  assert.equal(totalXp(store.completeExercise(module, game.id)), 35);
  assert.equal(totalXp(new CourseProgressStore(storage, 'minijogos').load()), 35);
});

test('certificado da introdução usa a primeira conclusão válida do curso', () => {
  const firstCompletion = '2026-11-21T12:00:00.000Z';
  const completion = (criado_em, curso_id = 1) => ({ tipo: 'curso_concluido', curso_id, criado_em });
  assert.equal(courseCertificateDate(history([0, 1, 2, 3, 4]), 1), undefined);
  assert.equal(courseCertificateDate([
    completion('2026-11-30T12:00:00.000Z'),
    completion('2026-11-20T12:00:00.000Z', 2),
    completion('data inválida'),
    completion(firstCompletion)
  ], 1), firstCompletion);
});

test('catálogo exibe os seis cursos em breve, conserva a busca e abre os detalhes certos', async () => {
  const navigation = router();
  const events = [];
  const page = new DashboardPage(navigation, { registrarAtividade: async event => events.push(event) }, new Curso());
  assert.equal(page.cursos.length, 7);
  assert.equal(page.cursos.filter(course => course.disponivel).length, 1);
  assert.equal(new Set(page.cursos.map(course => course.id)).size, 7);

  page.termoBusca = 'programacao';
  assert.equal(page.cursosFiltrados.length, 2);
  for (const course of upcomingCourses) {
    const image = fs.readFileSync(path.join(__dirname, '../src', course.imagem));
    assert.equal(image.readUInt16BE(0), 0xffd8);
    await page.abrirCurso(course);
    assert.deepEqual(Array.from(navigation.paths.at(-1)), ['/courses/em-breve', course.id]);
    const details = new ComingSoonPage({ snapshot: { paramMap: { get: () => String(course.id) } } });
    assert.equal(details.curso.titulo, course.titulo);
  }
  assert.equal(events.length, 0);
  await page.abrirCurso(page.cursos[0]);
  assert.deepEqual(Array.from(navigation.paths.at(-1)), ['/courses']);
  assert.equal(events[0].cursoId, page.cursos[0].id);
  assert.equal(splashDestination('/courses/em-breve/2', true), '/courses/em-breve/2');
});

test('perfil abre arquivo e câmera, mostra prévia e salva a foto apenas para a conta atual', async () => {
  const photo = 'data:image/jpeg;base64,Zm90by10ZXN0ZQ==';
  const legacy = 'https://example.test/avatar.png';
  const metadata = { full_name: 'Aluno', avatar_url: legacy };
  let tracksStopped = 0;
  let frames = 0;
  browserWindow.localStorage = memoryStorage();
  browserDocument.createElement = tag => {
    assert.equal(tag, 'canvas');
    return {
      getContext: () => ({
        fillRect: () => {},
        drawImage: (_source, x, y, w, h, dx, dy, dw, dh) => {
          frames++;
          assert.deepEqual([x, y, w, h, dx, dy, dw, dh], [80, 0, 480, 480, 0, 0, 320, 320]);
        }
      }),
      toDataURL: type => { assert.equal(type, 'image/jpeg'); return photo; }
    };
  };
  browserNavigator.mediaDevices = {
    getUserMedia: async request => {
      assert.equal(request.video.facingMode.ideal, 'user');
      assert.equal(request.audio, false);
      return { getTracks: () => [{ stop: () => tracksStopped++ }] };
    }
  };
  const auth = {
    usuarioAtual: async () => ({ data: { user: { id: 'aluno-teste', user_metadata: metadata } } }),
    atualizarPerfil: async () => assert.fail('Salvar somente a foto não deve enviar dados ao Supabase')
  };
  const page = new ProfilePage({}, auth);
  await page.ionViewWillEnter();
  assert.equal(page.fotoPerfil, legacy);

  const file = new File(['fake image'], 'escolhida.png', { type: 'image/png' });
  const input = { files: [file], value: file.name };
  await page.escolherFoto(input);
  assert.equal(input.value, '');
  assert.equal(page.fotoPerfil, photo);
  assert.equal(loadProfilePhoto('aluno-teste', metadata), legacy);
  await page.salvarPerfil();
  assert.equal(loadProfilePhoto('aluno-teste', metadata), photo);
  assert.equal(loadProfilePhoto('outra-conta', {}), defaultProfilePhoto);

  const video = { videoWidth: 640, videoHeight: 480, play: async () => {} };
  await page.abrirCamera(video);
  assert.equal(page.cameraPronta, true);
  page.tirarFoto(video);
  assert.equal(page.cameraAberta, false);
  assert.equal(video.srcObject, null);
  assert.equal(tracksStopped, 1);
  assert.equal(frames, 2);

  page.usarFotoPadrao();
  await page.salvarPerfil();
  assert.equal(loadProfilePhoto('aluno-teste', metadata), defaultProfilePhoto);
});

test('a abertura acontece uma vez e preserva a página solicitada sem atrasar a recuperação', () => {
  const router = {
    getCurrentNavigation: () => ({ initialUrl: '/curso-completo?origem=curso' }),
    serializeUrl: url => url,
    createUrlTree: (commands, extras) => ({ path: commands[0], next: extras.queryParams.next })
  };
  const guard = new StartupGuard(router);
  const start = guard.canMatch({ path: 'curso-completo' });
  assert.equal(start.path, '/splash');
  assert.equal(start.next, '/curso-completo?origem=curso');
  assert.equal(guard.canMatch({ path: 'splash' }), true);
  assert.equal(guard.canMatch({ path: 'curso-completo' }), true);
  const recovery = new StartupGuard(router);
  assert.equal(recovery.canMatch({ path: 'redefinir-senha' }), true);
  assert.equal(recovery.canMatch({ path: 'home' }), true);
  assert.equal(splashDestination(start.next, true), start.next);
  assert.equal(splashDestination(start.next, false), '/home');
  assert.equal(splashDestination('//outro-site.example', true), '/dashboard');
});

test('a splash aparece sozinha e volta para o login sem botão de reprodução', async () => {
  browserWindow.location = { search: '' };
  browserWindow.matchMedia = () => ({ matches: true });
  const template = fs.readFileSync(path.join(__dirname, '../src/app/splash/splash.page.html'), 'utf8');
  assert.doesNotMatch(template, /Reproduzir animação|previewMode/);
  assert.match(template, /splash-motion/);
  const theme = fs.readFileSync(path.join(__dirname, '../src/theme/nexus.scss'), 'utf8');
  assert.match(theme, /prefers-reduced-motion: reduce\)\s*{\s*#nexus-app :not\(\.splash-motion, \.splash-motion \*\)/);

  let finish;
  const navigation = new Promise(resolve => { finish = resolve; });
  const page = new SplashPage({ navigateByUrl: finish }, {
    sessaoAtual: async () => ({ data: { session: null } })
  });
  page.ionViewWillEnter();
  page.ionViewDidEnter();
  assert.equal(page.active, true);
  await new Promise(resolve => setTimeout(resolve, 550));
  assert.equal(page.leaving, false);
  assert.equal(await navigation, '/home');
  page.ionViewDidLeave();
  assert.equal(page.active, false);
});

test('PIX simulado bloqueia acesso, preserva pendência e cancelamento e libera só após aprovação', () => {
  const storage = memoryStorage();
  const store = new CourseProgressStore(storage, 'first-user');
  const module = courseModules[0];
  assert.equal(store.confirmPix(demoPixCode), null);
  assert.equal(store.completeLesson(module).lessons[module.id], undefined);
  assert.equal(store.changePayment('pending').payment, 'pending');
  assert.equal(new CourseProgressStore(storage, 'first-user').load().payment, 'pending');
  assert.equal(store.changePayment('cancelled').payment, 'cancelled');
  assert.equal(store.confirmPix(demoPixCode), null);
  assert.equal(store.changePayment('pending').payment, 'pending');
  assert.equal(store.confirmPix('outro QR'), null);
  assert.equal(store.load().payment, 'pending');
  assert.equal(store.confirmPix(demoPixCode).payment, 'approved');
  assert.equal(store.changePayment('cancelled').payment, 'approved');
  assert.equal(new CourseProgressStore(storage, 'another-user').load().payment, 'idle');
});

test('o QR distribuído é legível e confirma o PIX na mesma operação que o código colado', () => {
  const svg = fs.readFileSync(path.join(__dirname, '../src/assets/curso-completo/pix-demo.svg'), 'utf8');
  const [, width, height] = svg.match(/viewBox="0 0 (\d+) (\d+)"/).map(Number);
  const pixels = new Uint8ClampedArray(width * height * 4).fill(255);
  for (const [, left, top, side] of svg.matchAll(/M(\d+),(\d+)l(\d+),0/g)) {
    for (let y = +top; y < +top + +side; y++) {
      for (let x = +left; x < +left + +side; x++) {
        const index = 4 * (y * width + x);
        pixels.fill(0, index, index + 3);
      }
    }
  }
  const decoded = decodeQr(pixels, width, height, { inversionAttempts: 'dontInvert' });
  assert.equal(decoded?.data, demoPixCode);
  const store = new CourseProgressStore(memoryStorage(), 'camera-test');
  store.changePayment('pending');
  assert.equal(store.confirmPix(decoded.data).payment, 'approved');
});

test('cadastro avisa para confirmar o e-mail, login trata senha inválida e recuperação usa a URL certa', async () => {
  const fakeEmail = 'aluno@example.test';
  const fakePassword = 'senha-ficticia-7';
  let secondConfirmation = 'senha-diferente-7';
  const actions = [];
  let loginError = { message: 'Invalid login credentials' };
  const page = new HomePage({}, { navigate: async args => actions.push(args[0]) }, {
    cadastrar: async (email, password, name) => {
      assert.equal(email, fakeEmail);
      assert.equal(password, fakePassword);
      assert.equal(name, 'Aluno');
      return { data: { session: null } };
    },
    login: async () => ({ error: loginError }),
    enviarRecuperacaoSenha: async (email, redirect) => {
      assert.equal(email, fakeEmail);
      actions.push(redirect);
      return {};
    }
  });
  page.loginForm = {
    invalid: false,
    reset: ({ email }) => assert.equal(email, fakeEmail),
    get: () => ({ valid: true, value: fakeEmail }),
    getRawValue: () => ({ email: fakeEmail, password: fakePassword })
  };
  page.registerForm = {
    invalid: false,
    reset: () => {},
    getRawValue: () => ({
      email: fakeEmail,
      password: fakePassword,
      confirmation: fakePassword,
      secondConfirmation,
      acceptedTerms: true,
      name: 'Aluno'
    })
  };
  page.mode = 'register';
  await page.onRegisterSubmit();
  assert.equal(page.mode, 'register');
  assert.match(page.errorMessage, /confirmações/);
  secondConfirmation = fakePassword;
  await page.onRegisterSubmit();
  assert.equal(page.mode, 'login');
  assert.match(page.successMessage, /confirma/i);
  await page.onLoginSubmit();
  assert.match(page.errorMessage, /incorretos/i);
  loginError = null;
  await page.onLoginSubmit();
  assert.equal(actions[0], '/dashboard');
  browserWindow.location = { origin: 'http://127.0.0.1:4200' };
  await page.onPasswordRecovery();
  assert.equal(actions[1], 'http://127.0.0.1:4200/redefinir-senha');
  assert.match(page.recoveryMessage, /redefinir a senha/);
});

test('avaliação corrige apenas respostas completas e conserva notas e XP sem repetir prêmios', () => {
  const storage = memoryStorage();
  const store = new CourseProgressStore(storage, 'student');
  const module = courseModules[0];
  const answers = rightAnswers(module);
  const first = answers.map((answer, index) => index === 0 ? answer : (answer + 1) % module.questions[index].opcoes.length);
  store.changePayment('pending');
  store.confirmPix(demoPixCode);
  assert.equal(store.recordAttempt(module, answers), null);
  assert.equal(gradeAssessment(module.questions, [0, -1, 0]), null);
  assert.equal(totalXp(store.completeLesson(module)), 10);
  assert.equal(totalXp(store.completeLesson(module)), 10);
  const failed = store.recordAttempt(module, first);
  assert.equal(gradeAssessment(module.questions, failed.attempt.answers).grade, 3.3);
  assert.equal(moduleCompletedAt(failed.progress, module), undefined);
  assert.equal(totalXp(failed.progress), 60);
  const passed = store.recordAttempt(module, answers);
  assert.ok(moduleCompletedAt(passed.progress, module));
  assert.equal(totalXp(passed.progress), 150);
  assert.equal(totalXp(store.recordAttempt(module, answers).progress), 150);
  assert.equal(new CourseProgressStore(storage, 'student').load().attempts[module.id].length, 3);
});

test('certificado e 200 XP só são liberados com todos os módulos completos e os vídeos estão no projeto', () => {
  const store = new CourseProgressStore(memoryStorage(), 'student');
  store.changePayment('pending');
  store.confirmPix(demoPixCode);
  for (const [index, module] of courseModules.entries()) {
    const media = path.join(__dirname, '../src/assets/curso-completo', module.id);
    const video = fs.readFileSync(media + '.mp4');
    assert.equal(video.toString('ascii', 4, 8), 'ftyp');
    assert.ok(fs.existsSync(media + '.vtt'));
    assert.ok(fs.existsSync(media + '.txt'));
    store.completeLesson(module);
    assert.equal(courseCompletedAt(store.load()), undefined);
    const { progress } = store.recordAttempt(module, rightAnswers(module));
    assert.equal(Boolean(courseCompletedAt(progress)), index === courseModules.length - 1);
  }
  assert.equal(totalXp(store.load()), 950);
});

test('link de recuperação é retirado da URL antes do login e consumido uma única vez', () => {
  const redirects = [];
  const history = { state: null, replaceState: (...args) => redirects.push(args[2]) };
  capturePasswordRecovery({ hash: '#type=signup&access_token=regular' }, history);
  assert.equal(redirects.length, 0);
  capturePasswordRecovery({ hash: '#type=recovery&access_token=temporary&refresh_token=temporary' }, history);
  assert.equal(redirects[0], '/redefinir-senha');
  assert.equal(takeRecoveryTokens().access_token, 'temporary');
  assert.equal(takeRecoveryTokens(), undefined);
  capturePasswordRecovery({ hash: '#type=recovery&error_code=otp_expired' }, history);
  assert.equal(redirects[1], '/redefinir-senha');
  assert.equal(takeRecoveryTokens(), undefined);
});

test('a tela libera a aula após a simulação e a avaliação depois de assistir ao vídeo', async () => {
  browserWindow.localStorage = memoryStorage();
  injections.set(SupabaseService, { sessaoAtual: async () => ({
    data: { session: { user: { id: 'player-test', user_metadata: {} } } }
  }) });
  const page = new CompleteCoursePage();
  await page.ionViewWillEnter();
  assert.equal(page.view, 'overview');
  page.go('checkout');
  page.changePayment('pending');
  assert.equal(page.progress.payment, 'pending');
  page.confirmPix('QR incorreto');
  assert.equal(page.view, 'checkout');
  page.confirmPix(demoPixCode);
  assert.equal(page.progress.payment, 'approved');
  assert.equal(page.view, 'lessons');
  const ranges = end => ({ duration: 30, played: { length: 1, start: () => 0, end: () => end } });
  page.onVideoEnded(ranges(8));
  assert.equal(page.xp, 0);
  page.onVideoEnded(ranges(30));
  assert.equal(page.xp, 10);
  page.onVideoEnded(ranges(30));
  assert.equal(page.xp, 10);
  page.startAssessment();
  page.submitAssessment();
  assert.equal(page.attempts.length, 0);
  page.answers = rightAnswers(page.activeModule);
  page.submitAssessment();
  assert.equal(page.result.grade, 10);
  assert.equal(page.completedCount, 1);
  assert.equal(page.xp, 150);
  const reopened = new CompleteCoursePage();
  await reopened.ionViewWillEnter();
  assert.equal(reopened.view, 'lessons');
  assert.equal(reopened.completedCount, 1);
  assert.equal(reopened.xp, 150);
});

test('sete práticas: respostas corretas aprovam; vazias, parciais e ordem invertida não', () => {
  assert.equal(PRATICAS.flat().length, 7);
  for (const pratica of PRATICAS.flat()) {
    assert.equal(avaliarPratica(pratica, answer(pratica)), true, pratica.id);
    assert.equal(avaliarPratica(pratica, { escolhas: [], ordem: [], associacoes: {} }), false, pratica.id);
    const errado = answer(pratica);
    if (pratica.tipo === 'multipla') errado.escolhas = pratica.opcoes.map(o => o.id);
    if (pratica.tipo === 'ordem') errado.ordem.reverse();
    if (pratica.tipo === 'associacao') delete errado.associacoes[pratica.itens[0].id];
    assert.equal(avaliarPratica(pratica, errado), false, pratica.id);
  }
});
test('componente não emite aprovação para resposta errada nem duplica aprovação', () => {
  const c = new PraticaComponent(); c.pratica = PRATICAS[0][1]; c.ngOnChanges();
  c.selecionar('admin'); c.verificar(); assert.equal(c.aprovada.events.length, 0);
  c.resposta = answer(c.pratica); c.verificar(); c.verificar();
  assert.equal(c.aprovada.events.length, 1); assert.equal(c.bloqueada, true);
});
test('progresso restaura revisões, bloqueia salto de aula e limpa ao trocar usuário', () => {
  const curso = new Curso(); assert.equal(curso.marcarAulaConcluida(3), false);
  curso.restaurarProgresso([0, 1]); assert.equal(curso.getAula(1).bloqueada, false); assert.equal(curso.getAula(2).bloqueada, false); assert.equal(curso.getAula(3).bloqueada, true);
  curso.restaurarProgresso([]); assert.equal(curso.getAula(1).bloqueada, true); assert.equal(curso.getAula(0).concluida, false);
});
test('prática só desbloqueia conclusão após salvar; erro permite tentar novamente; restaura pelo curso/aula', async () => {
  const curso = new Curso(); const rows = []; let fail = true;
  const service = { buscarHistorico: async () => rows, registrarAtividade: async item => {
    if (item.tipo === 'quiz_concluido' && fail) throw Error('offline');
    rows.push({ ...item, curso_id: item.cursoId, aula_indice: item.aulaIndice });
  } };
  const page = new LessonPage(router(), {}, service, curso); await page.carregarAula();
  assert.equal(page.podeConcluir, false);
  await page.marcarConcluida(); assert.equal(rows.some(r => r.tipo === 'aula_concluida'), false);
  await page.salvarPratica(page.praticas[0]); assert.equal(page.concluidas.size, 0); assert.ok(page.errosPraticas[page.praticas[0].id]);
  fail = false;
  for (const pratica of page.praticas) await page.salvarPratica(pratica);
  assert.equal(page.podeConcluir, true);
  const refreshed = new LessonPage(router(), {}, service, new Curso()); await refreshed.carregarAula(); assert.equal(refreshed.concluidas.size, 2);
  await refreshed.marcarConcluida(); assert.equal(refreshed.curso.getAula(0).concluida, true);
  const other = new LessonPage(router(), {}, { ...service, buscarHistorico: async () => [] }, new Curso()); await other.carregarAula(); assert.equal(other.concluidas.size, 0);
});
test('aula não reaproveita progresso quando o banco falha', async () => {
  const curso = new Curso(); curso.restaurarProgresso([0, 1, 2, 3, 4]);
  const page = new LessonPage(router(), {}, { buscarHistorico: async () => { throw Error('offline'); } }, curso);
  await page.carregarAula(); assert.equal(page.aula, null); assert.equal(curso.quizLiberado, false); assert.ok(page.mensagemErro);
});
test('quiz exige resposta em cada pergunta e preserva seleção ao voltar', async () => {
  const page = new QuizPage(router(), { buscarHistorico: async () => history([0,1,2,3,4]) }, new Curso());
  await page.ionViewWillEnter(); await page.proximaPergunta(); assert.equal(page.perguntaAtual, 0);
  page.selecionarResposta(1); await page.proximaPergunta(); assert.equal(page.perguntaAtual, 1); assert.equal(page.respostaSelecionada, null);
  await page.proximaPergunta(); assert.equal(page.perguntaAtual, 1);
  page.perguntaAnterior(); assert.equal(page.respostaSelecionada, 1);
});
test('resultado só é confirmado após INSERT em lote; falha pode ser repetida sem refazer quiz', async () => {
  let fail = true; const writes = [];
  const service = { buscarHistorico: async () => history([0,1,2,3,4]), registrarAtividades: async rows => { writes.push(rows); if (fail) throw Error('offline'); } };
  const page = new QuizPage(router(), service, new Curso()); await page.ionViewWillEnter();
  for (const pergunta of page.perguntas) { page.selecionarResposta(pergunta.respostaCorreta); await page.proximaPergunta(); }
  assert.equal(page.nota, 100); assert.equal(page.registroSalvo, false); assert.equal(page.curso.quizConcluido, false); assert.ok(page.erroRegistro);
  assert.equal(writes[0].length, 2); fail = false; await page.salvarResultado(); assert.equal(page.registroSalvo, true); assert.equal(page.curso.quizConcluido, true);
  await page.salvarResultado(); assert.equal(writes.length, 2);
});
test('quiz não registra curso concluído com nota insuficiente e bloqueia entrada sem progresso', async () => {
  const r = router(); const blocked = new QuizPage(r, { buscarHistorico: async () => [] }, new Curso()); await blocked.ionViewWillEnter(); assert.equal(r.paths[0][0], '/courses');
  let written; const page = new QuizPage(router(), { buscarHistorico: async () => history([0,1,2,3,4]), registrarAtividades: async rows => { written = rows; } }, new Curso());
  await page.ionViewWillEnter(); for (const pergunta of page.perguntas) { page.selecionarResposta((pergunta.respostaCorreta + 1) % pergunta.opcoes.length); await page.proximaPergunta(); }
  assert.equal(page.nota, 0); assert.equal(written.length, 1); assert.equal(written[0].tipo, 'quiz_concluido');
});
test('serviço filtra pelo usuário autenticado e atribui o mesmo ID a todos os registros do lote', async () => {
  const service = new SupabaseService(); let filter; let inserted;
  service.supabase = { auth: { getUser: async () => ({ data: { user: { id: 'usuario-teste' } }, error: null }) }, from: table => {
    assert.equal(table, 'historico');
    return { insert: async rows => { inserted = rows; return { error: null }; }, select: () => ({ eq: (column, value) => { filter = [column, value]; return { order: async () => ({ data: [], error: null }) }; } }) };
  } };
  await service.buscarHistorico(); assert.deepEqual(filter, ['usuario_id', 'usuario-teste']);
  await service.registrarAtividades([{ tipo: 'quiz_concluido', titulo: 'Avaliação' }, { tipo: 'curso_concluido', titulo: 'Curso' }]);
  assert.equal(inserted.length, 2); assert.ok(inserted.every(row => row.usuario_id === 'usuario-teste'));
  service.supabase.auth.getUser = async () => ({ data: { user: null }, error: null });
  await assert.rejects(service.registrarAtividade({ tipo: 'quiz_concluido', titulo: 'Teste' }), /não autenticado/);
});
