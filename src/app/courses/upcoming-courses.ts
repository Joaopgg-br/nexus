export interface CourseSummary {
  id: number;
  titulo: string;
  categoria: string;
  descricao: string;
  imagem: string;
  duracao?: string;
  disponivel: boolean;
}

export const upcomingCourses: readonly CourseSummary[] = [
  {
    id: 2, titulo: 'Primeiros passos com Python', categoria: 'Programação',
    descricao: 'Da lógica de programação aos seus primeiros scripts.',
    imagem: 'assets/courses/python.jpg', disponivel: false
  },
  {
    id: 3, titulo: 'Desenvolvimento Web', categoria: 'Desenvolvimento',
    descricao: 'Conheça HTML, CSS e JavaScript para criar suas páginas.',
    imagem: 'assets/courses/web.jpg', disponivel: false
  },
  {
    id: 4, titulo: 'Java e Orientação a Objetos', categoria: 'Programação',
    descricao: 'Explore classes, objetos e os fundamentos da linguagem Java.',
    imagem: 'assets/courses/java.jpg', disponivel: false
  },
  {
    id: 5, titulo: 'Banco de Dados e SQL', categoria: 'Dados',
    descricao: 'Aprenda a organizar dados e escrever suas primeiras consultas.',
    imagem: 'assets/courses/sql.jpg', disponivel: false
  },
  {
    id: 6, titulo: 'Fundamentos de Redes', categoria: 'Infraestrutura',
    descricao: 'Entenda como dispositivos se conectam e trocam informações.',
    imagem: 'assets/courses/redes.jpg', disponivel: false
  },
  {
    id: 7, titulo: 'Design de Interfaces e UX', categoria: 'Design',
    descricao: 'Descubra como criar interfaces claras e boas experiências.',
    imagem: 'assets/courses/ux.jpg', disponivel: false
  }
];
