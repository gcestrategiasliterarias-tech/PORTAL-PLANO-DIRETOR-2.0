import { GoogleGenAI } from '@google/genai';

let aiClient: GoogleGenAI | null = null;

function getAIClient(): GoogleGenAI | null {
  if (aiClient) return aiClient;
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.warn('GEMINI_API_KEY is not defined. AI features will require API key configuration.');
    return null;
  }
  aiClient = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
  return aiClient;
}

export interface EditorialAssistRequest {
  action: 'suggest_ideas' | 'develop_idea' | 'script_reels' | 'structure_carousel' | 'sequence_stories' | 'check_coherence' | 'detect_repetition';
  ideaText?: string;
  theme?: string;
  format?: string;
  strategicGoal?: string;
  brandContext?: string;
  existingPosts?: { title: string; theme: string; format?: string; date?: string }[];
}

export async function runEditorialAI(request: EditorialAssistRequest): Promise<{ result: string; model: string }> {
  const ai = getAIClient();
  if (!ai) {
    return {
      result: 'Configuração de IA necessária: a chave GEMINI_API_KEY não foi detectada no ambiente. Adicione a chave no painel de segredos do Google AI Studio para ativar as respostas automáticas da IA Editorial.',
      model: 'indisponível',
    };
  }

  const systemInstruction = `Você é o assistente de Inteligência Artificial Editorial do programa de mentoria "Plano Diretor | GC Estratégias Literárias".
Seu público-alvo são escritores, escritoras e ilustradores mentorados que buscam desenvolver autoridade, presença profissional e conexão autêntica com leitores e editoras.
Diretrizes:
- Tom de voz: sofisticado, acolhedor, profissional, encorajador e estratégico.
- Nunca prometa números mágicos, viralização ou vendas garantidas.
- Todo conteúdo é uma sugestão técnica para revisão humana prévia.
- Diferencie repetições evidentes de temas apenas semelhantes. Quando apontar repetição ou semelhança, apresente a comparação objetiva.
- Formate a resposta com títulos limpos e estrutura em tópicos claros em língua portuguesa (Brasil).`;

  let userPrompt = '';

  switch (request.action) {
    case 'suggest_ideas':
      userPrompt = `Gere 5 ideias estratégicas de conteúdo para autor(a) ou ilustrador(a).
Tema central / foco: ${request.theme || 'Rotina criativa e autoridade literária'}
Objetivo estratégico: ${request.strategicGoal || 'Construção de audiência leitora qualificada'}
${request.brandContext ? `Diretrizes do Manual de Marca: ${request.brandContext}` : ''}
Apresente cada ideia com:
1. Gancho/Título da ideia
2. Formato sugerido (Reels, Carrossel, Foto com legenda, Stories)
3. Objetivo do post (Atrativo, Conexão, Autoridade ou Conversão)
4. Ângulo de abordagem`;
      break;

    case 'develop_idea':
      userPrompt = `Desenvolva em detalhes a seguinte ideia de conteúdo literário:
"${request.ideaText}"
Objetivo estratégico: ${request.strategicGoal || 'Engajamento de leitores'}
Formato preferido: ${request.format || 'Carrossel / Post estático'}
${request.brandContext ? `Manual de marca: ${request.brandContext}` : ''}
Estruture:
- Gancho inicial para prender a atenção
- Linha de raciocínio principal (3 a 5 pontos)
- Sugestão de legenda completa
- Sugestão de imagem ou visual
- Pergunta final / Chamada para ação (CTA)`;
      break;

    case 'script_reels':
      userPrompt = `Crie um roteiro completo de Reels (30 a 60 segundos) com base na seguinte ideia/tema:
"${request.ideaText || request.theme}"
Objetivo: ${request.strategicGoal || 'Atrair novos leitores'}
${request.brandContext ? `Diretrizes de marca: ${request.brandContext}` : ''}
Estruture o roteiro em tabela/seções:
- Gancho visual e verbal (primeiros 3 segundos)
- Desenvolvimento em 3 blocos visuais e falados com indicações de texto na tela
- Desfecho e CTA para engajamento
- Dica de áudio ou ritmo de gravação`;
      break;

    case 'structure_carousel':
      userPrompt = `Crie uma estrutura detalhada de carrossel (8 a 10 telas) para Instagram sobre:
"${request.ideaText || request.theme}"
Objetivo: ${request.strategicGoal || 'Salvar e compartilhar / Autoridade'}
${request.brandContext ? `Manual de marca: ${request.brandContext}` : ''}
Para cada tela (Slide 1 a 10), indique:
- Título da tela
- Texto principal (curto e legível)
- Elemento visual ou ícone recomendado
- Slide final com chamada específica para salvar ou comentar`;
      break;

    case 'sequence_stories':
      userPrompt = `Crie uma sequência estratégica de 5 a 7 Stories sobre:
"${request.ideaText || request.theme}"
Objetivo: ${request.strategicGoal || 'Gerar conversa no Direct / Venda'}
Estruture Story por Story com:
- Enquadramento / Tipo (Texto, Vídeo cara a cara, Caixa de perguntas, Enquete)
- O que falar ou escrever
- Elemento interativo (figurinha de enquete, termômetro, etc.)`;
      break;

    case 'check_coherence':
      userPrompt = `Analise a coerência da seguinte ideia de conteúdo:
Ideia: "${request.ideaText}"
Objetivo estratégico do autor: "${request.strategicGoal}"
${request.brandContext ? `Posicionamento da marca: ${request.brandContext}` : ''}
Avalie:
1. Alinhamento: A ideia realmente contribui para o objetivo citado?
2. Pontos fortes da proposta.
3. Riscos ou ruídos de comunicação (se houver).
4. Ajustes recomendados para aumentar a efetividade literária.`;
      break;

    case 'detect_repetition':
      userPrompt = `Analise se a nova ideia proposta:
"${request.ideaText}"
apresenta redundâncias, repetições excessivas ou forte sobreposição com os seguintes conteúdos já planejados/publicados pelo mentorado:
${JSON.stringify(request.existingPosts || [], null, 2)}

Importante:
- Se houver repetição evidente de tema e formato, aponte com qual publicação anterior ela conflita e fundamente a comparação.
- Se for apenas um tema semelhante mas com ângulo novo e válido, esclareça a diferença e como diferenciar ainda mais.
- Sugira 2 variações inéditas para enriquecer a abordagem sem cansar a audiência.`;
      break;

    default:
      userPrompt = `Auxilie o mentorado com a seguinte solicitação editorial: ${request.ideaText || request.theme}`;
  }

  const response = await ai.models.generateContent({
    model: 'gemini-3.8-flash',
    contents: userPrompt,
    config: {
      systemInstruction,
      temperature: 0.7,
    },
  });

  return {
    result: response.text || 'Não foi possível gerar uma resposta no momento.',
    model: 'gemini-3.8-flash',
  };
}

export interface MenteeSummaryData {
  fullName: string;
  specialty?: string;
  bio?: string;
  books: { title: string; year: string; publisher: string; genre: string }[];
  projects: { provisionalTitle: string; stage: string; estimatedPub: string; nextAction: string }[];
  goals: { title: string; period: string; progress: number; status: string }[];
  tasks: { title: string; status: string; dueDate: string; priority: string }[];
  devolutivas: { date: string; title: string; points: string; nextSteps: string; internalNotes?: string }[];
  checkpoints: { date: string; summary: string }[];
  appointments: { date: string; status: string; notes?: string }[];
}

export async function generateMenteeSummaryAI(data: MenteeSummaryData): Promise<{
  summaryText: string;
  objectives: string;
  ongoingProjects: string;
  activeGoals: string;
  pendingTasks: string;
  advances: string;
  upcomingEvents: string;
  pointsOfAttention: string;
  suggestedNextActions: string;
}> {
  const ai = getAIClient();
  if (!ai) {
    return {
      summaryText: 'IA não disponível: GEMINI_API_KEY ausente no ambiente.',
      objectives: 'Consulte os dados no perfil do mentorado.',
      ongoingProjects: data.projects.map((p) => `${p.provisionalTitle} (${p.stage})`).join('; ') || 'Nenhum projeto em andamento registrado.',
      activeGoals: data.goals.map((g) => `${g.title} [${g.progress}%]`).join('; ') || 'Nenhuma meta registrada.',
      pendingTasks: data.tasks.filter((t) => t.status !== 'Concluída').map((t) => t.title).join('; ') || 'Nenhuma tarefa pendente.',
      advances: 'Registros baseados nos lançamentos manuais.',
      upcomingEvents: data.appointments.map((a) => `${a.date}: ${a.status}`).join('; ') || 'Sem agendamentos futuros.',
      pointsOfAttention: 'Revisar devolutivas manuais da equipe.',
      suggestedNextActions: 'Definir na próxima mentoria.',
    };
  }

  const prompt = `Você é um analista de desenvolvimento literário interno da equipe do Plano Diretor (GC Estratégias Literárias).
Sua tarefa é sintetizar o panorama de acompanhamento do(a) mentorado(a) **${data.fullName}** com base EXCLUSIVAMENTE nos fatos registrados no banco de dados abaixo.

Dados reais do sistema:
- Especialidade: ${data.specialty || 'Não informada'}
- Bio: ${data.bio || 'Não informada'}
- Livros publicados: ${JSON.stringify(data.books)}
- Projetos em andamento: ${JSON.stringify(data.projects)}
- Metas: ${JSON.stringify(data.goals)}
- Tarefas: ${JSON.stringify(data.tasks)}
- Histórico de Devolutivas (incluindo anotações internas da equipe): ${JSON.stringify(data.devolutivas)}
- Checkpoints respondidos: ${JSON.stringify(data.checkpoints)}
- Mentorias e agendamentos: ${JSON.stringify(data.appointments)}

Regras cruciais:
1. NUNCA invente projetos, livros ou números não descritos acima.
2. Distinga claramente: FATOS REGISTRADOS vs. INTERPRETAÇÃO E SUGESTÕES DA EQUIPE.
3. Se alguma informação não estiver registrada (ex: sem livros ou sem metas cadastradas), declare expressamente que não há dados no sistema.
4. Responda em JSON rigoroso com a seguinte estrutura:
{
  "summaryText": "Visão geral executiva de 2 a 3 parágrafos sobre a situação atual do mentorado",
  "objectives": "Objetivos literários identificados ou declarados",
  "ongoingProjects": "Síntese dos projetos em andamento e suas etapas",
  "activeGoals": "Status das metas ativas e percentuais de conclusão",
  "pendingTasks": "Tarefas críticas que demandam atenção ou estão atrasadas",
  "advances": "Avanços concretos documentados",
  "upcomingEvents": "Próximos compromissos ou histórico recente",
  "pointsOfAttention": "Pontos de atenção documentados nas devolutivas e checkpoints",
  "suggestedNextActions": "Próximas ações recomendadas pela mentoria para o próximo ciclo"
}`;

  const response = await ai.models.generateContent({
    model: 'gemini-3.8-flash',
    contents: prompt,
    config: {
      temperature: 0.2,
      responseMimeType: 'application/json',
    },
  });

  try {
    const parsed = JSON.parse(response.text || '{}');
    return {
      summaryText: parsed.summaryText || 'Resumo gerado com base nos dados do sistema.',
      objectives: parsed.objectives || 'Sem objetivos cadastrados.',
      ongoingProjects: parsed.ongoingProjects || 'Nenhum projeto em andamento.',
      activeGoals: parsed.activeGoals || 'Nenhuma meta registrada.',
      pendingTasks: parsed.pendingTasks || 'Nenhuma tarefa pendente.',
      advances: parsed.advances || 'Sem registros de avanços.',
      upcomingEvents: parsed.upcomingEvents || 'Nenhum evento registrado.',
      pointsOfAttention: parsed.pointsOfAttention || 'Sem pontos de atenção registrados.',
      suggestedNextActions: parsed.suggestedNextActions || 'Aguardando próxima sessão.',
    };
  } catch (err) {
    console.error('Failed to parse AI mentee summary JSON:', err);
    return {
      summaryText: response.text || 'Erro ao estruturar resumo.',
      objectives: 'Verificar perfil.',
      ongoingProjects: '',
      activeGoals: '',
      pendingTasks: '',
      advances: '',
      upcomingEvents: '',
      pointsOfAttention: '',
      suggestedNextActions: '',
    };
  }
}
