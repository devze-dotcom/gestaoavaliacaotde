export type UserTipo = 'ADMIN' | 'AUTOR';

export type FormatoAula = 'PRESENCIAL' | 'EAD' | 'SEMI-PRESENCIAL';

export type TurnoDisciplina = 'VESPERTINO' | 'NOTURNO';

export type TipoQuestao = 'ABERTA' | 'MULTIPLA_ESCOLHA';

export type NivelDificuldade = 'FACIL' | 'MEDIA' | 'DIFICIL';

export type TipoAvaliacao =
  | 'AV1'
  | 'AV1-SEGUNDA-CHAMADA'
  | 'AV1-ADAPTADA'
  | 'AV1-ADAPTADA-SEGUNDA-CHAMADA'
  | 'AV2'
  | 'AV2-SEGUNDA-CHAMADA'
  | 'AV2-ADAPTADA'
  | 'AV2-ADAPTADA-SEGUNDA-CHAMADA'
  | 'FINAL'
  | 'FINAL-SEGUNDA-CHAMADA'
  | 'FINAL-ADAPTADA'
  | 'FINAL-ADAPTADA-SEGUNDA-CHAMADA';

export const FORMATOS_AULA: { value: FormatoAula; label: string }[] = [
  { value: 'PRESENCIAL', label: 'Presencial' },
  { value: 'EAD', label: 'EAD (Ensino a Distância)' },
  { value: 'SEMI-PRESENCIAL', label: 'Semi-Presencial' },
];

export const TURNOS_DISCIPLINA: { value: TurnoDisciplina; label: string }[] = [
  { value: 'VESPERTINO', label: 'Vespertino' },
  { value: 'NOTURNO', label: 'Noturno' },
];

export const TIPOS_QUESTAO: { value: TipoQuestao; label: string }[] = [
  { value: 'MULTIPLA_ESCOLHA', label: 'Múltipla Escolha' },
  { value: 'ABERTA', label: 'Discursiva / Aberta' },
];

export const NIVEIS_DIFICULDADE: { value: NivelDificuldade; label: string }[] = [
  { value: 'FACIL', label: 'Fácil' },
  { value: 'MEDIA', label: 'Média' },
  { value: 'DIFICIL', label: 'Difícil' },
];

export const TIPOS_AVALIACAO: { value: TipoAvaliacao; label: string; grupo: string }[] = [
  { value: 'AV1', label: 'AV1 — Regular', grupo: 'AV1' },
  { value: 'AV1-SEGUNDA-CHAMADA', label: 'AV1 — 2ª Chamada', grupo: 'AV1' },
  { value: 'AV1-ADAPTADA', label: 'AV1 — Adaptada', grupo: 'AV1' },
  { value: 'AV1-ADAPTADA-SEGUNDA-CHAMADA', label: 'AV1 — Adaptada (2ª Chamada)', grupo: 'AV1' },
  { value: 'AV2', label: 'AV2 — Regular', grupo: 'AV2' },
  { value: 'AV2-SEGUNDA-CHAMADA', label: 'AV2 — 2ª Chamada', grupo: 'AV2' },
  { value: 'AV2-ADAPTADA', label: 'AV2 — Adaptada', grupo: 'AV2' },
  { value: 'AV2-ADAPTADA-SEGUNDA-CHAMADA', label: 'AV2 — Adaptada (2ª Chamada)', grupo: 'AV2' },
  { value: 'FINAL', label: 'Exame Final — Regular', grupo: 'FINAL' },
  { value: 'FINAL-SEGUNDA-CHAMADA', label: 'Exame Final — 2ª Chamada', grupo: 'FINAL' },
  { value: 'FINAL-ADAPTADA', label: 'Exame Final — Adaptada', grupo: 'FINAL' },
  { value: 'FINAL-ADAPTADA-SEGUNDA-CHAMADA', label: 'Exame Final — Adaptada (2ª Chamada)', grupo: 'FINAL' },
];

export interface PageQuery {
  page?: number;
  size?: number;
  sort?: string;
}

export interface PageResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  first: boolean;
  last: boolean;
}

export interface StandardError {
  timestamp?: string;
  status?: number;
  error?: string;
  message?: string;
  path?: string;
  errors?: Record<string, string>;
}

export interface MessageResponse {
  mensagem: string;
  timestamp: string;
}

/* Auth */
export interface LoginRequest {
  email: string;
  senha: string;
}

export interface LoginResponse {
  token: string;
  tipoToken: string;
  id: number;
  nome: string;
  email: string;
  tipo: UserTipo;
}

/* Users */
export interface ItemResumo {
  id: number;
  nome: string;
}

export interface UserResponse {
  id: number;
  nome: string;
  email: string;
  tipo: UserTipo;
  cursos: ItemResumo[];
  disciplinas: ItemResumo[];
}

export interface UserCreateRequest {
  nome: string;
  email: string;
  senha: string;
  tipo: UserTipo;
  cursoIds?: number[];
  disciplinaIds?: number[];
}

export interface UserUpdateRequest {
  nome: string;
  email: string;
}

export interface RedefinirSenhaRequest {
  senhaAnterior: string;
  novaSenha: string;
}

/* Cursos */
export interface CursoRequest {
  nome: string;
  descricao?: string;
  formatoAula: FormatoAula;
}

export interface CursoResponse {
  id: number;
  nome: string;
  descricao?: string;
  formatoAula: FormatoAula;
}

/* Disciplinas */
export interface DisciplinaRequest {
  nome: string;
  descricao?: string;
  cargaHoraria: number;
  turno: TurnoDisciplina;
  cursoId: number;
}

export interface DisciplinaResponse {
  id: number;
  nome: string;
  descricao?: string;
  cargaHoraria: number;
  turno: TurnoDisciplina;
  cursoId: number;
  cursoNome: string;
}

/* Questões */
export interface QuestaoRequest {
  tipo: TipoQuestao;
  nivelDificuldade: NivelDificuldade;
  descricao: string;
  disciplinaId: number;
  quantidadeOpcoes?: number | null;
  opcoes?: string[];
  opcaoCorreta?: string | null;
}

export interface QuestaoResponse {
  id: number;
  tipo: TipoQuestao;
  nivelDificuldade: NivelDificuldade;
  descricao: string;
  disciplinaId: number;
  disciplinaNome: string;
  autorId: number;
  autorNome: string;
  quantidadeOpcoes?: number | null;
  opcoes: string[];
  opcaoCorreta?: string | null;
}

/* Avaliações */
export interface AvaliacaoRequest {
  cursoId: number;
  disciplinaId: number;
  semestre: string;
  docente: string;
  dataAvaliacao: string; // yyyy-MM-dd
  dataElaboracao?: string;
  tipo: TipoAvaliacao;
  valorAvaliacao: number;
  quantidadeQuestoesMultiplaEscolha: number;
  quantidadeQuestoesAbertas: number;
}

export interface QuestaoValorRequest {
  questaoId: number;
  valorQuestao: number;
}

export interface AssociarQuestoesRequest {
  questoes: QuestaoValorRequest[];
}

export interface QuestaoAssociadaResponse {
  associacaoId: number;
  ordem: number;
  questaoId: number;
  tipo: TipoQuestao;
  nivelDificuldade: NivelDificuldade;
  descricao: string;
  opcoes: string[];
  valorQuestao: number;
}

export interface AvaliacaoResponse {
  id: number;
  cursoId: number;
  cursoNome: string;
  disciplinaId: number;
  disciplinaNome: string;
  autorId: number;
  autorNome: string;
  semestre: string;
  docente: string;
  dataAvaliacao: string;
  dataElaboracao: string;
  tipo: TipoAvaliacao;
  valorAvaliacao: number;
  quantidadeQuestoesMultiplaEscolha: number;
  quantidadeQuestoesAbertas: number;
  questoes: QuestaoAssociadaResponse[];
}

/* Templates */
export interface TemplateRequest {
  nome: string;
  nomeArquivo: string;
}

export interface TemplateResponse {
  id: number;
  nome: string;
  nomeArquivo: string;
}
