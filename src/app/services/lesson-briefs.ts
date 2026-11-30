interface LessonBrief {
  scenario: string;
  points: readonly (readonly [string, string])[];
}

export const lessonBriefs: readonly LessonBrief[] = [
  { scenario: 'O portal escolar caiu, alguém alterou uma nota e um arquivo privado foi exposto.', points: [
    ['Disponibilidade', 'O portal precisa estar acessível quando a turma precisa dele.'],
    ['Integridade', 'A nota deve refletir o resultado verdadeiro.'],
    ['Confidencialidade', 'Só pessoas autorizadas podem ler o arquivo.']
  ] },
  { scenario: 'Uma mensagem urgente diz que sua conta será bloqueada e pede um código.', points: [
    ['Observe', 'Pedido inesperado de código e remetente estranho merecem atenção.'],
    ['Confirme', 'Abra o aplicativo ou portal oficial que você já conhece.'],
    ['Reporte', 'Preserve a mensagem e use o canal de denúncia.']
  ] },
  { scenario: 'Um serviço que você usa avisa que houve vazamento de senhas.', points: [
    ['Senha exclusiva', 'Um vazamento em um serviço não deve abrir suas outras contas.'],
    ['Verificação extra', 'Ative MFA e guarde os códigos de recuperação em segurança.'],
    ['Cópias seguras', 'Guarde backups separados e teste se consegue restaurá-los.']
  ] },
  { scenario: 'Uma escola quer oferecer Wi-Fi a visitantes sem expor a rede interna.', points: [
    ['Separe', 'Visitantes, funcionários e administradores têm necessidades diferentes.'],
    ['Limite', 'Autorize somente as conexões necessárias para cada serviço.'],
    ['Revise', 'Retire exceções antigas quando os serviços forem desativados.']
  ] },
  { scenario: 'A equipe recebe um alerta de atividade incomum em um computador.', points: [
    ['Registre', 'Anote horário, sintomas e sistemas afetados.'],
    ['Avise', 'Acione a equipe responsável e siga o procedimento autorizado.'],
    ['Valide', 'Confirme que o serviço voltou e documente as melhorias.']
  ] }
];
