import { BaseSeeder } from '@adonisjs/lucid/seeders'
import { DateTime } from 'luxon'
import User from '#models/user'
import Video from '#models/video'
import Product from '#models/product'

const DEMO_USERS = [
  { username: 'ana_silva', displayName: 'Ana Silva', bio: 'Reviews sinceros de tech e rotina.' },
  { username: 'bruno_costa', displayName: 'Bruno Costa', bio: 'Testando gadgets todo dia.' },
  { username: 'carla_mendes', displayName: 'Carla Mendes', bio: 'Dicas de beleza e skincare.' },
  { username: 'diego_rocha', displayName: 'Diego Rocha', bio: 'Setup gamer e periféricos.' },
  { username: 'eduarda_lima', displayName: 'Eduarda Lima', bio: 'Moda acessível e achadinhos.' },
  { username: 'felipe_souza', displayName: 'Felipe Souza', bio: 'Cozinha prática no dia a dia.' },
  {
    username: 'gabriela_alves',
    displayName: 'Gabriela Alves',
    bio: 'Decoração minimalista para apê.',
  },
  {
    username: 'henrique_dias',
    displayName: 'Henrique Dias',
    bio: 'Ferramentas e faça você mesmo.',
  },
  {
    username: 'isabela_nunes',
    displayName: 'Isabela Nunes',
    bio: 'Unboxing de novidades da semana.',
  },
  {
    username: 'joao_pereira',
    displayName: 'João Pereira',
    bio: 'Comparativos rápidos antes de comprar.',
  },
  {
    username: 'kamila_ferreira',
    displayName: 'Kamila Ferreira',
    bio: 'Maquiagem e cuidados capilares.',
  },
  {
    username: 'lucas_oliveira',
    displayName: 'Lucas Oliveira',
    bio: 'Tecnologia, celulares e áudio.',
  },
  {
    username: 'mariana_castro',
    displayName: 'Mariana Castro',
    bio: 'Organização e casa inteligente.',
  },
  {
    username: 'nathan_ribeiro',
    displayName: 'Nathan Ribeiro',
    bio: 'Jogos de tabuleiro e consoles.',
  },
  { username: 'olivia_martins', displayName: 'Olívia Martins', bio: 'Looks do dia e tendências.' },
  { username: 'pedro_gomes', displayName: 'Pedro Gomes', bio: 'Receitas rápidas com airfryer.' },
  {
    username: 'rafaela_teixeira',
    displayName: 'Rafaela Teixeira',
    bio: 'Achadinhos que realmente valem a pena.',
  },
  {
    username: 'samuel_barbosa',
    displayName: 'Samuel Barbosa',
    bio: 'Testes extremos de produtos.',
  },
  {
    username: 'tatiana_cardoso',
    displayName: 'Tatiana Cardoso',
    bio: 'Dicas de presentes criativos.',
  },
  {
    username: 'vinicius_araujo',
    displayName: 'Vinícius Araújo',
    bio: 'Reviews curtos em menos de 1 minuto.',
  },
]

const DEMO_VIDEOS = [
  {
    title: 'Unboxing completo e primeiras impressões',
    description:
      'Acabei de receber e já fiz o teste completo. Qualidade de construção surpreendeu bastante pelo preço!',
  },
  {
    title: 'Vale a pena comprar em 2026?',
    description:
      'Usei por 30 dias seguidos antes de gravar esse vídeo para trazer uma opinião honesta.\nPontos positivos: acabamento excelente, fácil de usar e ótimo custo-benefício.\nPonto de atenção: poderia vir com manual mais detalhado, mas nada que atrapalhe no dia a dia.',
  },
  {
    title: 'Teste rápido na prática',
    description: 'Mostrando em 10 segundos como funciona no uso real.',
  },
  {
    title: 'Achadinho que mudou minha rotina',
    description: 'Não achei que ia usar tanto assim, hoje não vivo sem!',
  },
  {
    title: 'Comparando o modelo novo com o antigo',
    description:
      'Será que a diferença de preço compensa? Confere o resultado no vídeo e comenta o que achou!',
  },
  {
    title: 'Review sincero depois de 2 semanas',
    description: 'Sem patrocínio: tudo o que gostei e o que poderia melhorar.',
  },
  {
    title: 'Top 1 da minha lista de compras',
    description: 'Se você estava em dúvida, esse vídeo é o sinal que faltava.',
  },
  {
    title: 'O detalhe que ninguém te conta',
    description: 'Preste atenção na parte final do vídeo antes de fechar o pedido.',
  },
  {
    title: 'Testando o produto mais pedido nos comentários',
    description:
      'Vocês pediram muito e finalmente consegui trazer o teste completo aqui no perfil!',
  },
  {
    title: 'Chegou super rápido! Olha a qualidade',
    description: 'Veio muito bem embalado e exatamente igual às fotos do anúncio.',
  },
  {
    title: 'Guia rápido de configuração',
    description:
      'Passo a passo simples para tirar da caixa e começar a usar em menos de 2 minutos.',
  },
  {
    title: 'Custo-benefício absurdo!',
    description: 'Difícil encontrar algo nessa faixa de preço entregando tudo isso.',
  },
  {
    title: 'Mostrando os acessórios que vêm na caixa',
    description: 'Tudo o que acompanha o kit original para você já saber o que esperar.',
  },
  {
    title: 'Teste de durabilidade no dia a dia',
    description: 'Já levou vários usos intensos e continua intacto como no primeiro dia.',
  },
  {
    title: 'Dica para aproveitar 100% do produto',
    description: 'Muita gente não sabe desse truque que facilita demais o uso.',
  },
  {
    title: 'Presente perfeito por menos do que você imagina',
    description: 'Ótima opção para presentear sem gastar muito.',
  },
  {
    title: 'Antes e depois usando o produto',
    description: 'A diferença aparece logo na primeira utilização!',
  },
  {
    title: 'Respondendo dúvidas dos comentários',
    description: 'Juntei as 3 perguntas que mais apareceram no último vídeo e respondi tudo aqui.',
  },
  {
    title: 'Mini review express em 10 segundos',
    description: 'Direto ao ponto: nota 9,5/10.',
  },
  {
    title: 'Meu favorito do mês no Marketplace',
    description: 'Fechei o mês testando vários itens e esse disparou na frente de todos os outros.',
  },
]

export default class extends BaseSeeder {
  async run() {
    const users: User[] = []

    for (const [i, item] of DEMO_USERS.entries()) {
      const phoneSuffix = String(10000001 + i)
      const user = await User.firstOrCreate(
        { username: item.username },
        {
          username: item.username,
          displayName: item.displayName,
          email: `${item.username}@teste.com`,
          phoneNumber: `219${phoneSuffix}`,
          birthDate: DateTime.fromISO('1998-05-15').plus({ months: i * 5 }),
          password: '12345678',
          role: 'user',
          bio: item.bio,
        }
      )
      users.push(user)
    }

    const products = await Product.query().orderBy('id', 'asc')

    for (const [i, item] of DEMO_VIDEOS.entries()) {
      const owner = users[i % users.length]
      // Vincula produtos nos primeiros 16 vídeos e deixa 4 sem produto para testar ambos os casos
      const product = i < 16 && products.length > 0 ? products[i % products.length] : null

      await Video.firstOrCreate(
        { title: item.title, userId: owner.id },
        {
          title: item.title,
          description: item.description,
          url: '/uploads/videos/Gatinho.mp4',
          userId: owner.id,
          productId: product ? product.id : null,
        }
      )
    }
  }
}
