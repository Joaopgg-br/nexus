import type { PerguntaQuiz } from '../services/curso';

export interface CourseModule {
  id: string;
  title: string;
  lesson: string;
  description: string;
  duration: string;
  captions: readonly string[];
  questions: PerguntaQuiz[];
}

function question(pergunta: string, opcoes: string[], respostaCorreta: number, explicacao: string): PerguntaQuiz {
  return { pergunta, opcoes, respostaCorreta, explicacao };
}

export const courseModules: CourseModule[] = [
  {
    id: 'fundamentos', title: 'Fundamentos', lesson: 'Os três pilares da proteção',
    description: 'Identifique impactos sobre confidencialidade, integridade e disponibilidade.',
    duration: '0:30',
    captions: [
      'Confidencialidade: dados pessoais ficam visíveis apenas a quem precisa deles.',
      'Integridade: notas e cadastros permanecem corretos e mudanças podem ser verificadas.',
      'Disponibilidade: alunos e professores conseguem acessar o portal quando precisam.'
    ],
    questions: [
      question('Quem deve conseguir consultar um prontuário escolar?', ['Qualquer pessoa da escola', 'Somente quem tem autorização e precisa do dado', 'Todos os usuários com conta'], 1, 'A confidencialidade depende de acesso autorizado. Uma conta no portal não concede acesso a todos os dados.'),
      question('Uma nota foi alterada sem autorização. Qual pilar foi afetado?', ['Integridade', 'Disponibilidade', 'Confidencialidade'], 0, 'A nota perdeu sua confiabilidade. Ela pode continuar disponível e visível apenas às pessoas autorizadas.'),
      question('O portal fica fora do ar no prazo da entrega. Qual pilar deve ser restaurado?', ['Integridade', 'Confidencialidade', 'Disponibilidade'], 2, 'O problema observado é de acesso ao serviço no momento necessário.')
    ]
  },
  {
    id: 'ameacas', title: 'Ameaças e sinais de alerta', lesson: 'Como verificar uma mensagem suspeita',
    description: 'Pratique a verificação de remetentes e aprenda a reportar mensagens suspeitas.',
    duration: '0:30',
    captions: [
      'Desconfie de mensagens urgentes que pedem códigos, senhas ou dados pessoais.',
      'Confirme a solicitação em um canal oficial que você já conhece.',
      'Reporte a mensagem por um canal confiável e preserve o contexto para análise.'
    ],
    questions: [
      question('Uma mensagem pede um código que acabou de chegar. O que fazer?', ['Enviar somente os primeiros números', 'Responder solicitando o nome do atendente', 'Guardar o código e verificar o pedido pelo canal oficial'], 2, 'O código é uma credencial temporária. A verificação independente evita confiar no próprio remetente suspeito.'),
      question('Qual é um canal independente para confirmar um aviso?', ['Aplicativo oficial que você já usa', 'Link oferecido no aviso', 'Telefone escrito na mesma mensagem'], 0, 'Use um canal conhecido antes de receber o aviso. Contatos fornecidos na mensagem podem fazer parte do engano.'),
      question('Qual medida ajuda a equipe a analisar o ocorrido?', ['Encaminhar a mensagem para todos', 'Usar o canal oficial de denúncia', 'Responder com seus dados para testar'], 1, 'O relato pelo canal oficial fornece evidências sem aumentar a exposição.')
    ]
  },
  {
    id: 'identidade', title: 'Identidade e acesso', lesson: 'Senhas, MFA e permissões',
    description: 'Combine acessos limitados, senhas exclusivas e autenticação multifator.',
    duration: '0:30',
    captions: [
      'Uma senha longa e exclusiva limita o impacto de um vazamento em outro serviço.',
      'A autenticação multifator adiciona uma verificação. Proteja também os códigos de recuperação.',
      'Dê a cada pessoa só o acesso necessário para realizar seu trabalho.'
    ],
    questions: [
      question('Qual configuração limita o impacto de vazamentos entre serviços?', ['Senha longa e exclusiva em cada serviço', 'Uma única senha longa em todos os sites', 'Mesma senha com o nome do site no final'], 0, 'A exclusividade impede que o segredo de uma conta funcione automaticamente em outra.'),
      question('O que fazer com códigos de recuperação?', ['Enviar ao grupo da turma', 'Colar em um perfil público', 'Guardar em local seguro e privado'], 2, 'Os códigos permitem recuperar acesso e precisam da mesma proteção que outras credenciais.'),
      question('Uma monitora só consulta relatórios. Qual acesso faz sentido?', ['Administrar todas as contas', 'Ler apenas os relatórios necessários', 'Editar e publicar todos os relatórios'], 1, 'O menor privilégio concede somente as permissões exigidas para a tarefa.')
    ]
  },
  {
    id: 'redes', title: 'Proteção de redes', lesson: 'Redes separadas e regras claras',
    description: 'Analise por que serviços administrativos e redes de visitantes têm escopos distintos.',
    duration: '0:30',
    captions: [
      'Separe redes de visitantes, trabalho e administração conforme suas necessidades.',
      'Permita apenas as conexões exigidas por cada serviço.',
      'Revise regras e registros quando houver mudanças no ambiente.'
    ],
    questions: [
      question('Por que separar a rede de visitantes da rede administrativa?', ['Para remover a necessidade de senhas', 'Para limitar a exposição dos serviços internos', 'Para oferecer acesso administrativo aos visitantes'], 1, 'A separação faz com que o acesso de visitante tenha alcance limitado.'),
      question('Uma regra antiga libera um serviço desativado. O que fazer?', ['Deixar a regra para sempre', 'Dar acesso a outros serviços pela mesma regra', 'Revisar e retirar a exceção após confirmar que não é necessária'], 2, 'Regras obsoletas ampliam a exposição. A revisão confirma que a retirada não interrompe uma função legítima.'),
      question('Qual critério usar ao liberar uma conexão?', ['Necessidade documentada do serviço', 'Quantidade de pessoas online', 'Rapidez para criar uma regra ampla'], 0, 'O acesso tem de seguir uma necessidade concreta, com alcance proporcional.')
    ]
  },
  {
    id: 'incidentes', title: 'Resposta a incidentes', lesson: 'Da triagem à recuperação',
    description: 'Organize o relato, a contenção autorizada e a validação da recuperação.',
    duration: '0:30',
    captions: [
      'Registre o que observou, quando ocorreu e quais sistemas foram afetados.',
      'Avise a equipe responsável e siga o procedimento autorizado de contenção.',
      'Valide a recuperação e registre o que pode ser melhorado para a próxima vez.'
    ],
    questions: [
      question('Qual informação ajuda na triagem de um alerta?', ['Um palpite apresentado como certeza', 'O horário e os sintomas observados', 'A senha de todos os usuários afetados'], 1, 'Hora, sintomas e sistemas afetados dão à equipe fatos verificáveis para priorizar a resposta.'),
      question('Quem deve coordenar ações durante um incidente na escola?', ['Qualquer pessoa que veja o alerta', 'A primeira pessoa que publicar sobre ele', 'A equipe indicada no procedimento de resposta'], 2, 'A equipe responsável sabe quais ações foram autorizadas e pode preservar as evidências.'),
      question('Depois de restaurar um serviço, qual é o próximo cuidado?', ['Validar o funcionamento e observar se os sintomas voltam', 'Encerrar todo monitoramento', 'Apagar o relato para evitar dúvidas'], 0, 'A validação verifica a recuperação, e o monitoramento ajuda a detectar sinais recorrentes.')
    ]
  }
];

export const demoPixCode = 'NEXUS-PIX-DEMONSTRATIVO-CURSO-COMPLETO';
