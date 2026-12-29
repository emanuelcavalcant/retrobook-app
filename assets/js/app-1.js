(() => {
  const urlParams = new URLSearchParams(window.location.search);
  const isCapacitorOrWebView =
    Boolean(window.Capacitor || window.cordova) ||
    window.location.hostname === 'appassets.androidplatform.net' ||
    (window.location.protocol === 'file:' && window.location.pathname.includes('/android_asset/')) ||
    (window.location.hostname === 'localhost' && /Android/i.test(navigator.userAgent));
  if (urlParams.get('app') === '1' || isCapacitorOrWebView) {
    document.body.classList.add('is-app');
  }

  const ua = navigator.userAgent || '';
  const isDesktopOS = /Windows NT|X11|Linux x86_64|CrOS/i.test(ua) && !/Android/i.test(ua);
  const isIpadOS = !isDesktopOS && navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1 && window.matchMedia('(pointer: coarse)').matches;
  const isIOS = /iPhone|iPad|iPod/i.test(ua) || isIpadOS;
  const isMobileDevice = /Android|webOS|BlackBerry|IEMobile|Opera Mini/i.test(ua) || isIOS;
  const isDesktopBrowser = !isMobileDevice;
  const APK_CONFIG = {
    url: 'https://github.com/emanuelcavalcant/retrobook-app/releases/latest/download/RetroBook.apk',
    filename: 'RetroBook.apk',
    version: 'v1.0'
  };

  const W = 1080, H = 1920;
  const SW = 1500, SH = 500;
  const MONTHS_PT = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
  const MONTHS_SHORT = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
  const WEEKDAYS_PT = ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado'];

  const SHARED_RETRO_TEMPLATES = [
    { id: 'mosaico-glow', name: '01 Mosaico Glow', sub: 'Mosaico 4 colunas em destaque + autor, gênero e favorito' },
    { id: 'top5-cards', name: '02 Top 5 Cards', sub: 'Grade assimétrica com 5 cards colecionáveis e capas 2:3' },
    { id: 'editorial-grid', name: '03 Editorial Grid', sub: 'Layout editorial cinza-minimalista com serifa clássica e arco preto' },
    { id: 'checkpoint-mint', name: '04 Checkpoint Mint', sub: 'Cartas ciano-menta inclinadas + capa 2:3 + resumo em grade' },
    { id: 'ticket-holografico', name: '05 Ticket Holográfico', sub: 'Ingresso holográfico pastel perfurado' },
    { id: 'ticket-neon', name: '06 Ticket Neon', sub: 'Ingresso noturno escuro com brilho ciano' },
    { id: 'street-menu', name: '07 Street Menu', sub: 'Blocos divididos com alvos, pílulas e números gigantes' },
    { id: 'wrapped-editorial', name: '08 Wrapped Editorial', sub: 'Papel editorial claro com capa 2:3, listas e ano gigante' },
    { id: 'wrapped-dark', name: '09 Wrapped Dark', sub: 'Versão noturna com capa 2:3 e destaque neon' }
  ];
  const TORRE_TEMPLATES = [ // só na retrospectiva mensal
    { id: 'torre-obsidiana', name: '10 A Torre Escura', sub: 'Seus livros empilhados numa torre, com a altura em cm e uma comparação' },
    { id: 'torre-pastel', name: '11 A Torre Clara', sub: 'A mesma torre em papel claro, com cartões em tons pastel' },
    { id: 'diario-mes', name: '12 Diário do Mês', sub: 'Calendário com as capas no dia em que você terminou, a ficha de cada livro e a comparação com o mês anterior' }
  ];
  const ANO_TEMPLATES = [ // só na retrospectiva anual
    { id: 'meu-ano', name: '10 Meu Ano', occLabel: 'Anual', sub: 'O ano mês a mês, os livros que marcaram, seus gêneros e as notas que você deu' }
  ];

  const TEMPLATES_BY_OCCASION = {
    annual: [...SHARED_RETRO_TEMPLATES, ...ANO_TEMPLATES].map(t => ({ ...t, title: 'Retrospectiva Anual' })),
    monthly: [...SHARED_RETRO_TEMPLATES, ...TORRE_TEMPLATES].map(t => ({ ...t, title: 'Retrospectiva Mensal' })),
    single: [
      { id: 'card-holografico', name: '01 Card Holográfico', title: 'Livro Único', sub: 'Cartão assimétrico holográfico com capa inclinada e selo' },
      { id: 'diario-lab', name: '02 Diário Lab', title: 'Livro Único', sub: 'Prancheta verde-limão com pasta creme, clipe, fitas e ficha' },
      { id: 'editorial-grid-livro', name: '03 Editorial Grid', title: 'Livro Único', sub: 'Diário de leitura editorial cinza com capa 2:3 e ficha' },
      { id: 'bilhete-holo', name: '04 Bilhete Holo', title: 'Livro Único', sub: 'Ingresso holográfico perfurado' },
      { id: 'checkpoint-mint-livro', name: '05 Checkpoint Mint', title: 'Livro Único', sub: 'Cartas ciano-menta inclinadas + capa 2:3 + ficha da leitura' },
      { id: 'nossa-leitura', name: '06 Nossa Leitura', title: 'Livro Único', sub: 'Papel creme com capa inclinada e o progresso no fio, no estilo da Nossa Retrospectiva' },
      { id: 'resenha-escura', name: '07 Resenha Escura', title: 'Livro Único', sub: 'Capa, números da leitura, sua resenha e os gêneros, em fundo escuro', story: true },
      { id: 'resenha-clara', name: '08 Resenha Clara', title: 'Livro Único', sub: 'A mesma ficha com a sua resenha, em papel claro', story: true }
    ]
  };
  const STICKER_TEMPLATES = TEMPLATES_BY_OCCASION.single.filter(t => !t.story); // story: modelo que só existe em Story

  const SPECIAL_BOOKS_CATALOG = [
    {
      id: 'principe-cruel', renderer: 'principe-cruel', shortTitle: 'O Príncipe Cruel', title: 'O Príncipe Cruel',
      author: 'Holly Black', pages: 324, days: 9, genre: 'Fantasia Feérica',
      artUrl: 'https://i.imgur.com/xBohNNK.jpeg', stickerArtUrl: 'https://i.imgur.com/YBZEQWE.png',
      isbns: ['850111555X', '9788501115553', '9786555872798'],
      matchTitle: (t) => /oprincipecruel|principecruel|thecruelprince/.test(t)
    },
    {
      id: 'rei-perverso', renderer: 'rei-perverso', shortTitle: 'O Rei Perverso', title: 'O Rei Perverso',
      author: 'Holly Black', pages: 320, days: 10, genre: 'Fantasia Feérica',
      artUrl: 'https://i.imgur.com/PNUiRec.jpeg', stickerArtUrl: 'https://i.imgur.com/SnUtSUO.png',
      isbns: ['8501118834', '9788501118837'],
      matchTitle: (t) => /oreiperverso|reiperverso|thewickedking|wickedking/.test(t)
    },
    {
      id: 'dorian-gray', renderer: 'dorian-gray', shortTitle: 'O Retrato de Dorian Gray', title: 'O Retrato de Dorian Gray',
      author: 'Oscar Wilde', pages: 272, days: 8, genre: 'Romance Gótico',
      artUrl: 'https://i.imgur.com/ydgDdjJ.jpeg', stickerArtUrl: 'https://i.imgur.com/1E3jKTG.jpeg',
      isbns: ['8563560433', '9788563560438'],
      matchTitle: (t) => /oretratodedoriangray|retratodedoriangray|pictureofdoriangray|doriangray/.test(t)
    },
    {
      id: 'a-metamorfose', renderer: 'metamorfose', shortTitle: 'A Metamorfose', title: 'A Metamorfose',
      author: 'Franz Kafka', pages: 96, days: 3, genre: 'Ficção Absurdista',
      artUrl: 'https://i.imgur.com/60aRdW6.png', stickerArtUrl: 'https://i.imgur.com/JBauiCO.png',
      isbns: ['8571646856', '9788571646858', '6587817211', '9786587817214', '8594318782', '9788594318787', '6555792299', '9786555792294'],
      matchTitle: (t) => /ametamorfose|themetamorphosis/.test(t) || t === 'metamorfose'
    },
    {
      id: 'jogos-vorazes-amanhecer', renderer: 'jogos-vorazes-amanhecer', shortTitle: 'Amanhecer na Colheita', title: 'Jogos Vorazes: Amanhecer na Colheita',
      author: 'Suzanne Collins', pages: 448, days: 9, genre: 'Distopia',
      artUrl: 'https://i.imgur.com/geHlyFV.jpeg', stickerArtUrl: 'https://i.imgur.com/jLFG2i6.png',
      isbns: ['6555325208', '9786555325201'], titleLines: ['JOGOS VORAZES', 'AMANHECER NA COLHEITA'],
      matchTitle: (t) => /amanhecernacolheita|sunriseonthereaping/.test(t) || (/jogosvorazes/.test(t) && /amanhecer|colheita/.test(t))
    },
    {
      id: 'jogos-vorazes-cantiga', renderer: 'jogos-vorazes-dark', shortTitle: 'A Cantiga dos Pássaros', title: 'Jogos Vorazes: A Cantiga dos Pássaros e das Serpentes',
      author: 'Suzanne Collins', pages: 576, days: 12, genre: 'Distopia',
      artUrl: 'https://i.imgur.com/XqB52I6.jpeg', stickerArtUrl: 'https://i.imgur.com/jF47y1J.png',
      isbns: ['6555323892', '9786555323894'], titleLines: ['JOGOS VORAZES', 'A CANTIGA DOS PÁSSAROS', 'E DAS SERPENTES'], fadeColor: 'rgba(14, 4, 4, 0.90)',
      matchTitle: (t) => /cantigadospassaros|passarosedasserpentes|songbirdsandsnakes/.test(t) || (/jogosvorazes/.test(t) && /cantiga|serpentes/.test(t))
    },
    {
      id: 'jogos-vorazes-em-chamas', renderer: 'jogos-vorazes-dark', shortTitle: 'Em Chamas', title: 'Jogos Vorazes: Em Chamas',
      author: 'Suzanne Collins', pages: 416, days: 8, genre: 'Distopia',
      artUrl: 'https://i.imgur.com/XZgV5JO.jpeg', stickerArtUrl: 'https://i.imgur.com/Jn9Vqmn.png',
      isbns: ['6555321458', '9786555321456'], titleLines: ['JOGOS VORAZES', 'EM CHAMAS'], fadeColor: 'rgba(16, 4, 2, 0.90)',
      matchTitle: (t) => /emchamas|catchingfire/.test(t)
    },
    {
      id: 'jogos-vorazes-a-esperanca', renderer: 'jogos-vorazes-dark', shortTitle: 'A Esperança', title: 'Jogos Vorazes: A Esperança',
      author: 'Suzanne Collins', pages: 424, days: 8, genre: 'Distopia',
      artUrl: 'https://i.imgur.com/3N8q2RD.jpeg', stickerArtUrl: 'https://i.imgur.com/ptaHsTW.png',
      isbns: ['6555321466', '9786555321463'], titleLines: ['JOGOS VORAZES', 'A ESPERANÇA'], fadeColor: 'rgba(16, 4, 4, 0.90)',
      matchTitle: (t) => /aesperanca|mockingjay/.test(t) || (/jogosvorazes/.test(t) && /esperanca/.test(t))
    },
    {
      id: 'jogos-vorazes', renderer: 'jogos-vorazes-dark', shortTitle: 'Jogos Vorazes', title: 'Jogos Vorazes',
      author: 'Suzanne Collins', pages: 400, days: 7, genre: 'Distopia',
      artUrl: 'https://i.imgur.com/7HrIF6p.jpeg', stickerArtUrl: 'https://i.imgur.com/9PTb9cX.png',
      isbns: ['655532144X', '9786555321449'], titleLines: ['JOGOS', 'VORAZES'], fadeColor: 'rgba(16, 4, 4, 0.90)',
      matchTitle: (t) => (/jogosvorazes|thehungergames/.test(t)) && !/emchamas|esperanca|cantiga|passaros|serpentes|amanhecer|colheita|catchingfire|mockingjay|songbirds|sunrise/.test(t)
    }
  ];

  const PT_LUCKY_CATALOG = [
    { isbn: '9788535914849', title: '1984', author: 'George Orwell', genre: 'Distopia', pages: 416, synopsis: 'Winston Smith tenta preservar sua lucidez e liberdade em um regime totalitário onde o Grande Irmão vigia cada pensamento.' },
    { isbn: '9788535909555', title: 'A Revolução dos Bichos', author: 'George Orwell', genre: 'Clássicos', pages: 152, synopsis: 'Uma fábula mordaz sobre os animais de uma fazenda que se rebelam contra os humanos em busca de igualdade.' },
    { isbn: '9786555320350', title: 'A Hora da Estrela', author: 'Clarice Lispector', genre: 'Literatura Brasileira', pages: 88, synopsis: 'A história comovente da nordestina Macabéa tentando existir na cidade grande, narrada com lirismo único.' },
    { isbn: '9788535911121', title: 'Capitães da Areia', author: 'Jorge Amado', genre: 'Literatura Brasileira', pages: 280, synopsis: 'Acompanhe o cotidiano, as aventuras e os sonhos de um grupo de meninos abandonados nas ruas de Salvador.' },
    { isbn: '9786559100538', title: 'Dom Casmurro', author: 'Machado de Assis', genre: 'Clássicos', pages: 408, synopsis: 'Bentinho revisita suas memórias de juventude e a paixão por Capitu, deixando uma das maiores dúvidas da literatura.' },
    { isbn: '9788535920420', title: 'Memórias Póstumas de Brás Cubas', author: 'Machado de Assis', genre: 'Clássicos', pages: 368, synopsis: 'Um defunto autor decide contar sua vida com ironia afiada, pessimismo elegante e humor genial.' },
    { isbn: '9788582850350', title: 'Vidas Secas', author: 'Graciliano Ramos', genre: 'Literatura Brasileira', pages: 176, synopsis: 'A luta pela sobrevivência de Fabiano, Sinhá Vitória e seus filhos diante da seca no sertão nordestino.' },
    { isbn: '9788535921182', title: 'Quarto de Despejo', author: 'Carolina Maria de Jesus', genre: 'Biografia & Memórias', pages: 200, synopsis: 'Diário real e impactante sobre a rotina, a fome e a esperança na favela do Canindé, em São Paulo.' },
    { isbn: '9788535929546', title: 'Torto Arado', author: 'Itamar Vieira Junior', genre: 'Literatura Brasileira', pages: 264, synopsis: 'Nas profundezas do sertão baiano, as irmãs Bibiana e Belonísia têm suas vidas marcadas para sempre por um segredo.' },
    { isbn: '9788551003534', title: 'Tudo é Rio', author: 'Carla Madeira', genre: 'Romance', pages: 210, synopsis: 'Uma narrativa poética e visceral sobre amor, perda, perdão e os caminhos inesperados do destino.' },
    { isbn: '9788595084759', title: 'O Hobbit', author: 'J.R.R. Tolkien', genre: 'Fantasia', pages: 336, synopsis: 'Bilbo Bolseiro deixa o conforto de sua toca para viver uma jornada épica ao lado de anões e do mago Gandalf.' },
    { isbn: '9788576573135', title: 'Duna', author: 'Frank Herbert', genre: 'Ficção Científica', pages: 680, synopsis: 'No planeta desértico Arrakis, Paul Atreides enfrenta intrigas políticas, profecias e os mistérios da especiaria.' },
    { isbn: '9788576572008', title: 'O Guia do Mochileiro das Galáxias', author: 'Douglas Adams', genre: 'Ficção Científica', pages: 208, synopsis: 'Segundos antes de a Terra ser demolida, Arthur Dent embarca em uma viagem intergaláctica hilária e absurda.' },
    { isbn: '9788594540188', title: 'Frankenstein', author: 'Mary Shelley', genre: 'Clássicos', pages: 304, synopsis: 'Victor Frankenstein cria vida a partir da matéria inanimada e precisa encarar as consequências de sua ambição.' },
    { isbn: '9786550970284', title: 'Noites Brancas', author: 'Fiódor Dostoiévski', genre: 'Clássicos', pages: 80, synopsis: 'Durante quatro noites luminosas em São Petersburgo, um sonhador solitário conhece Nástenka.' },
    { isbn: '9788573264586', title: 'Crime e Castigo', author: 'Fiódor Dostoiévski', genre: 'Clássicos', pages: 576, synopsis: 'O jovem Raskólnikov comete um crime e mergulha em um intenso embate psicológico entre culpa e redenção.' },
    { isbn: '9786580921416', title: 'A Morte de Ivan Ilitch', author: 'Liev Tolstói', genre: 'Clássicos', pages: 80, synopsis: 'Diante da finitude, um juiz bem-sucedido questiona o verdadeiro sentido das escolhas que fez em vida.' },
    { isbn: '9788525429216', title: 'Cem Anos de Solidão', author: 'Gabriel García Márquez', genre: 'Realismo Mágico', pages: 448, synopsis: 'A saga fascinante de sete gerações da família Buendía na mítica cidade de Macondo.' },
    { isbn: '9788535902778', title: 'A Sombra do Vento', author: 'Carlos Ruiz Zafón', genre: 'Mistério & Policial', pages: 400, synopsis: 'Em Barcelona, o jovem Daniel encontra um livro raro no Cemitério dos Livros Esquecidos que muda seu destino.' },
    { isbn: '9788535926019', title: 'Sapiens: Uma Breve História da Humanidade', author: 'Yuval Noah Harari', genre: 'História', pages: 464, synopsis: 'Um panorama envolvente sobre como nossa espécie conquistou o planeta e moldou sociedades e crenças.' },
    { isbn: '9788551004623', title: 'Os Sete Maridos de Evelyn Hugo', author: 'Taylor Jenkins Reid', genre: 'Ficção Contemporânea', pages: 360, synopsis: 'Uma lendária estrela de Hollywood decide revelar, enfim, os segredos de sua carreira e de seus sete casamentos.' },
    { isbn: '9788532530783', title: 'Harry Potter e a Pedra Filosofal', author: 'J.K. Rowling', genre: 'Fantasia', pages: 264, synopsis: 'Aos onze anos, Harry descobre ser um bruxo e parte para o primeiro ano na Escola de Magia e Bruxaria de Hogwarts.' },
    { isbn: '9788595081512', title: 'O Pequeno Príncipe', author: 'Antoine de Saint-Exupéry', genre: 'Clássicos', pages: 96, synopsis: 'Um piloto perdido no deserto encontra um pequeno viajante vindo de outro asteroide, cheio de perguntas sobre o essencial.' },
    { isbn: '9788565765015', title: 'A Culpa é das Estrelas', author: 'John Green', genre: 'Romance', pages: 288, synopsis: 'Hazel e Augustus se conhecem em um grupo de apoio e vivem um primeiro amor intenso, bem-humorado e inesquecível.' },
    { isbn: '9788580414394', title: 'A Paciente Silenciosa', author: 'Alex Michaelides', genre: 'Suspense', pages: 364, synopsis: 'Alicia nunca mais disse uma palavra após um crime chocante — até que um psicoterapeuta tenta desvendar seu silêncio.' },
    { isbn: '9788595086784', title: 'Percy Jackson e o Ladrão de Raios', author: 'Rick Riordan', genre: 'Fantasia', pages: 400, synopsis: 'Percy descobre que é filho de um deus grego e precisa cruzar os Estados Unidos para impedir uma guerra no Olimpo.' },
    { isbn: '9788576832959', title: 'O Sol é Para Todos', author: 'Harper Lee', genre: 'Clássicos', pages: 350, synopsis: 'Pelos olhos da pequena Scout, acompanhamos a defesa corajosa de um homem inocente no sul dos Estados Unidos.' },
    { isbn: '9788594318879', title: 'O Cortiço', author: 'Aluísio Azevedo', genre: 'Literatura Brasileira', pages: 272, synopsis: 'Um retrato vivo das tensões sociais, paixões e disputas de poder dentro de um cortiço carioca do século XIX.' },
    { isbn: '9788501112774', title: 'A Biblioteca da Meia-Noite', author: 'Matt Haig', genre: 'Ficção', pages: 308, synopsis: 'Entre a vida e a morte, Nora encontra uma biblioteca infinita onde cada livro revela uma versão diferente de sua própria vida.' },
    { isbn: '9788525056009', title: 'O Conde de Monte Cristo', author: 'Alexandre Dumas', genre: 'Clássicos', pages: 1664, synopsis: 'Traído e preso injustamente, Edmond Dantès escapa anos depois em busca de justiça e vingança.' },
    { isbn: '9788535933727', title: 'Ensaio Sobre a Cegueira', author: 'José Saramago', genre: 'Ficção', pages: 312, synopsis: 'Uma epidemia inexplicável de cegueira branca coloca à prova a solidariedade e a fragilidade da civilização.' },
    { isbn: '9788560280940', title: 'It: A Coisa', author: 'Stephen King', genre: 'Terror', pages: 1104, synopsis: 'Em Derry, um grupo de amigos enfrenta uma entidade maligna que desperta a cada 27 anos — na infância e na vida adulta.' }
  ];

  const GENRE_TRANSLATIONS = [
    [/science fiction|sci-fi|ficção científica/i, 'Ficção Científica'], [/fantasy|fantasia/i, 'Fantasia'],
    [/horror|terror/i, 'Terror'], [/thriller|suspense/i, 'Suspense'],
    [/mystery|detective|crime|mistério|policial/i, 'Mistério & Policial'], [/romance|love stories/i, 'Romance'],
    [/comics|graphic novels|manga|quadrinhos|mangá/i, 'HQ & Mangá'], [/young adult|juvenile fiction|jovem adulto/i, 'Jovem Adulto'],
    [/philosophy|filosofia/i, 'Filosofia'], [/psychology|psicologia/i, 'Psicologia'],
    [/biography|autobiography|memoir|biografia|memórias/i, 'Biografia & Memórias'], [/history|história/i, 'História'],
    [/classic|clássicos/i, 'Clássicos'], [/poetry|poesia/i, 'Poesia'], [/drama/i, 'Drama'],
    [/self-help|autoajuda/i, 'Desenvolvimento Pessoal'], [/nonfiction|non-fiction|não ficção/i, 'Não Ficção'], [/fiction|ficção/i, 'Ficção']
  ];

  const state = {
    activeView: 'home',
    sourceType: 'maratona', singleOnlyMode: false, rawHeaders: [], rawRows: [], colMap: {}, booksAll: [],
    isbnMeta: new Map(), titleMeta: new Map(), specialArtCache: new Map(),
    apiFoundCovers: 0, apiFoundGenres: 0, hasAnyDate: true,
    occasion: 'annual', singleFormat: 'story', oursFormat: 'story', selectedYear: null, selectedMonth: null, selectedBookKey: null,
    readerName: '', activeIndex: 0, templatePicked: false, suggestedFor: -1, activeSpecialKey: null, showStats: true, showStars: true, stats: null
  };
  const demoLanding = { booksAll: [], demoMonth: 9, demoSingleKey: '', statsByOccasion: { annual: null, monthly: null, single: null }, showcaseFilter: 'annual', homeFanMode: 'mix' };

  const VIEW_META = {
    feed: { title: 'Feed', sub: 'O que os leitores estão lendo' },
    focus: { title: 'Foco', sub: 'Seu tempo de leitura' },
    menu: { title: 'Menu', sub: 'Busque um livro, crie uma arte' },
    goals: { title: 'Metas', sub: 'Suas metas de leitura' },
    club: { title: 'Clube do Livro', sub: 'Leia junto com outros leitores' },
    home: { title: 'Início', sub: 'Conheça o RetroBook' },
    studio: { title: 'Estúdio', sub: 'Suas leituras em Stories e adesivos' },
    about: { title: 'Perfil', sub: 'Sua conta no RetroBook' },
    sobre: { title: 'Sobre', sub: 'A história, o Instagram e o aplicativo' }
  };

  const rbSplash = document.getElementById('rbSplash');
  const rbBusyModal = document.getElementById('rbBusyModal');
  const rbBusyTitle = document.getElementById('rbBusyTitle');
  const rbBusyText = document.getElementById('rbBusyText');
  const rbBusyBar = document.getElementById('rbBusyBar');
  const rbBusyPct = document.getElementById('rbBusyPct');

  const scrollProgressFill = document.getElementById('scrollProgressFill');
  const appSidebar = document.getElementById('appSidebar');
  const sidebarBrandBtn = document.getElementById('sidebarBrandBtn');
  const sidebarCreateBtn = document.getElementById('sidebarCreateBtn');
  const sidebarStudioBadge = document.getElementById('sidebarStudioBadge');
  const sidebarApkBtn = document.getElementById('sidebarApkBtn');

  const appTopbar = document.getElementById('appTopbar');
  const topbarBrandBtn = document.getElementById('topbarBrandBtn');
  const topbarTitle = document.getElementById('topbarTitle');
  const topbarSubtitle = document.getElementById('topbarSubtitle');
  const topbarProjectChip = document.getElementById('topbarProjectChip');
  const topbarProjectLabel = document.getElementById('topbarProjectLabel');
  const topbarOpenStudioBtn = document.getElementById('topbarOpenStudioBtn');
  const topbarApkBtn = document.getElementById('topbarApkBtn');

  const mobileTabBar = document.getElementById('mobileTabBar');
  const mtbIndicator = document.getElementById('mtbIndicator');
  const mtbStudioDot = document.getElementById('mtbStudioDot');

  const viewEls = {
    feed: document.getElementById('viewFeed'),
    focus: document.getElementById('viewFocus'),
    menu: document.getElementById('viewMenu'),
    goals: document.getElementById('viewGoals'),
    club: document.getElementById('viewClub'),
    home: document.getElementById('viewHome'),
    studio: document.getElementById('viewStudio'),
    about: document.getElementById('viewAbout'),
    sobre: document.getElementById('viewSobre')
  };

  const gfStoryRoot = document.getElementById('gfStoryRoot');
  const studioEmptyState = document.getElementById('studioEmptyState');
  const emptyOpenStudioBtn = document.getElementById('emptyOpenStudioBtn');
  const studioGrid = document.getElementById('studioGrid');

  const launchMaratonaBtn = document.getElementById('launchMaratonaBtn');
  const launchGenericBtn = document.getElementById('launchGenericBtn');
  const launchSingleBtn = document.getElementById('launchSingleBtn');
  const homeGoGalleryBtn = document.getElementById('homeGoGalleryBtn');
  const homeGoLuckyBtn = document.getElementById('homeGoLuckyBtn');
  const homeStickerPreview0 = document.getElementById('homeStickerPreview0');
  const homeStickerPreview1 = document.getElementById('homeStickerPreview1');
  const homeFanModePills = document.getElementById('homeFanModePills');

  const copyInstaBtn = document.getElementById('copyInstaBtn');
  const downloadApkBtn = document.getElementById('downloadApkBtn');
  const apkVersionTag = document.getElementById('apkVersionTag');
  const apkDownloadFeedback = document.getElementById('apkDownloadFeedback');
  const heroApkBtn = document.getElementById('heroApkBtn');
  const studioUploadModal = document.getElementById('studioUploadModal');
  const studioModalBody = document.getElementById('studioModalBody');
  const closeStudioModalBtn = document.getElementById('closeStudioModalBtn');
  const uploadCardSlot = document.getElementById('uploadCardSlot');
  const heroOpenStudioBtn = document.getElementById('heroOpenStudioBtn');

  const luckyAnotherBtn = document.getElementById('luckyAnotherBtn');
  const luckyUseInStudioBtn = document.getElementById('luckyUseInStudioBtn');
  const luckyStatusMsg = document.getElementById('luckyStatusMsg');
  const luckyResultCard = document.getElementById('luckyResultCard');
  const luckyIsbnBadge = document.getElementById('luckyIsbnBadge');
  const luckyGenreBadge = document.getElementById('luckyGenreBadge');
  const luckyPagesBadge = document.getElementById('luckyPagesBadge');
  const luckyBookTitle = document.getElementById('luckyBookTitle');
  const luckyBookAuthor = document.getElementById('luckyBookAuthor');
  const luckyBookSynopsis = document.getElementById('luckyBookSynopsis');
  const luckySynMore = document.getElementById('luckySynMore');
  let currentLuckyBook = null;

  const realShowcaseGrid = document.getElementById('realShowcaseGrid');
  const previewModal = document.getElementById('previewModal');
  const previewModalTitle = document.getElementById('previewModalTitle');
  const modalCanvasWrap = document.getElementById('modalCanvasWrap');
  const modalCanvas = document.getElementById('modalCanvas');
  const modalCtx = modalCanvas.getContext('2d');
  const closeModalBtn = document.getElementById('closeModalBtn');
  const modalTryStudioBtn = document.getElementById('modalTryStudioBtn');
  let modalContext = { occasion: 'annual', index: 0, specialSpec: null, isSticker: false };

  const iosSaveModal = document.getElementById('iosSaveModal');
  const iosSaveList = document.getElementById('iosSaveList');
  const iosSaveHint = document.getElementById('iosSaveHint');
  const closeIosSaveModalBtn = document.getElementById('closeIosSaveModalBtn');

  const srcMaratonaBtn = document.getElementById('srcMaratonaBtn');
  const srcGenericBtn = document.getElementById('srcGenericBtn');
  const srcSingleSearchBtn = document.getElementById('srcSingleSearchBtn');
  const sourceTip = document.getElementById('sourceTip');
  const uploadCard = document.getElementById('uploadCard');
  const dropZone = document.getElementById('dropZone');
  const csvInput = document.getElementById('csvInput');
  const togglePasteBtn = document.getElementById('togglePasteBtn');
  const pasteBox = document.getElementById('pasteBox');
  const pasteTextarea = document.getElementById('pasteTextarea');
  const processPasteBtn = document.getElementById('processPasteBtn');
  const errorBox = document.getElementById('errorBox');
  const csvHelp = document.getElementById('csvHelp'), csvTemplateBtn = document.getElementById('csvTemplateBtn');
  const singleSearchPanel = document.getElementById('singleSearchPanel');
  const singleSearchForm = document.getElementById('singleSearchForm');
  const bookSearchInput = document.getElementById('bookSearchInput');
  const bookSearchBtn = document.getElementById('bookSearchBtn');
  const manualSingleBtn = document.getElementById('manualSingleBtn');
  const searchStatusMsg = document.getElementById('searchStatusMsg');
  const bookSearchResults = document.getElementById('bookSearchResults');
  const loadingPanel = document.getElementById('loadingPanel');
  const spinnerDot = document.getElementById('spinnerDot');
  const loadingStageText = document.getElementById('loadingStageText');
  const loadingPercentText = document.getElementById('loadingPercentText');
  const progressFill = document.getElementById('progressFill');
  const loadingFileMeta = document.getElementById('loadingFileMeta');
  const loadingEtaText = document.getElementById('loadingEtaText');

  const occasionTabs = document.getElementById('occasionTabs');
  const occOursBtn = document.getElementById('occOursBtn');
  const oursFormatTabs = document.getElementById('oursFormatTabs');
  const occAnnualBtn = document.getElementById('occAnnualBtn');
  const occMonthlyBtn = document.getElementById('occMonthlyBtn');
  const occSingleBtn = document.getElementById('occSingleBtn');
  const singleFormatTabs = document.getElementById('singleFormatTabs');
  const fmtStoryBtn = document.getElementById('fmtStoryBtn');
  const fmtStickerBtn = document.getElementById('fmtStickerBtn');
  const singleStatusTabs = document.getElementById('singleStatusTabs');
  const statusFinishedBtn = document.getElementById('statusFinishedBtn');
  const statusReadingBtn = document.getElementById('statusReadingBtn');
  const studioQuickSearchBox = document.getElementById('studioQuickSearchBox');
  const studioSearchForm = document.getElementById('studioSearchForm');
  const studioSearchInput = document.getElementById('studioSearchInput');
  const studioSearchStatus = document.getElementById('studioSearchStatus');
  const studioSearchResults = document.getElementById('studioSearchResults');
  const yearSelect = document.getElementById('yearSelect');
  const monthSelect = document.getElementById('monthSelect');
  const bookSelect = document.getElementById('bookSelect');
  const singleStarsPicker = document.getElementById('singleStarsPicker');
  const singleStarsLabel = document.getElementById('singleStarsLabel');
  const readerNameInput = document.getElementById('readerNameInput');
  const studioSingleEditBox = document.getElementById('studioSingleEditBox');
  const editSingleTitle = document.getElementById('editSingleTitle');
  const editSingleAuthor = document.getElementById('editSingleAuthor');
  const editSinglePages = document.getElementById('editSinglePages');
  const editSingleGenre = document.getElementById('editSingleGenre');
  const singleProgressControl = document.getElementById('singleProgressControl');
  const editSingleCurrentPage = document.getElementById('editSingleCurrentPage');
  const progressLivePct = document.getElementById('progressLivePct');
  const progressLiveFill = document.getElementById('progressLiveFill');
  const progressLiveHint = document.getElementById('progressLiveHint');
  const editSingleStartDate = document.getElementById('editSingleStartDate');
  const endDateFieldWrap = document.getElementById('endDateFieldWrap');
  const editSingleDate = document.getElementById('editSingleDate');
  const singleDurationChip = document.getElementById('singleDurationChip');
  const editSingleCoverInput = document.getElementById('editSingleCoverInput');
  const editSingleCoverBtn = document.getElementById('editSingleCoverBtn');
  const warmSummaryLine = document.getElementById('warmSummaryLine');
  const singleBookMetaCard = document.getElementById('singleBookMetaCard');
  const singleCoverPreview = document.getElementById('singleCoverPreview');
  const singleIsbnMetaText = document.getElementById('singleIsbnMetaText');
  const apiStatusLine = document.getElementById('apiStatusLine');
  const genreEditorDrawer = document.getElementById('genreEditorDrawer');
  const genreEditorList = document.getElementById('genreEditorList');
  const galleryTitle = document.getElementById('galleryTitle');
  const gallerySubtitle = document.getElementById('gallerySubtitle');
  const stageCounter = document.getElementById('stageCounter');
  const thumbsStrip = document.getElementById('thumbsStrip');
  const storyFrame = document.getElementById('storyFrame');
  const previewNav = document.getElementById('previewNav'), previewTemplateName = document.getElementById('previewTemplateName');
  const storyCanvas = document.getElementById('storyCanvas');
  const mainCtx = storyCanvas.getContext('2d');
  let introFrame = 0; // entrada das capas em andamento (introCovers)
  const toggleStatsBtn = document.getElementById('toggleStatsBtn');
  const toggleStarsBtn = document.getElementById('toggleStarsBtn');
  const downloadCurrentBtn = document.getElementById('downloadCurrentBtn');
  const downloadCurrentLabel = document.getElementById('downloadCurrentLabel');
  const downloadAllBtn = document.getElementById('downloadAllBtn');

  const grainCanvas = document.createElement('canvas');
  grainCanvas.width = 180; grainCanvas.height = 180;
  const gCtx = grainCanvas.getContext('2d');
  const gData = gCtx.createImageData(180, 180);
  for (let i = 0; i < gData.data.length; i += 4) {
    const v = Math.random() * 255;
    gData.data[i] = v; gData.data[i + 1] = v; gData.data[i + 2] = v; gData.data[i + 3] = 20;
  }
  gCtx.putImageData(gData, 0, 0);
// =========================================================================
  // POP-UP GLOBAL DE CARREGAMENTO AO GERAR LAYOUTS
  // =========================================================================
  function showBusyModal(title = 'Gerando seu layout...', text = 'Preparando capa, fontes e visual editorial.', pct = 18) {
    if (!rbBusyModal) return;
    if (rbBusyTitle) rbBusyTitle.textContent = title;
    if (rbBusyText) rbBusyText.textContent = text;
    const p = Math.max(4, Math.min(100, Math.round(pct)));
    if (rbBusyBar) rbBusyBar.style.width = `${p}%`;
    if (rbBusyPct) rbBusyPct.textContent = `${p}%`;
    rbBusyModal.classList.remove('hidden');
  }
  function updateBusyModal(text, pct, title = null) {
    if (!rbBusyModal || rbBusyModal.classList.contains('hidden')) return;
    if (title && rbBusyTitle) rbBusyTitle.textContent = title;
    if (text && rbBusyText) rbBusyText.textContent = text;
    if (pct !== undefined && pct !== null) {
      const p = Math.max(4, Math.min(100, Math.round(pct)));
      if (rbBusyBar) rbBusyBar.style.width = `${p}%`;
      if (rbBusyPct) rbBusyPct.textContent = `${p}%`;
    }
  }
  function hideBusyModal() {
    if (rbBusyModal) rbBusyModal.classList.add('hidden');
  }

  // =========================================================================
  // NAVEGAÇÃO DO APP SHELL (SIDEBAR, TOPBAR & MOBILE TAB BAR)
  // =========================================================================
  // Com login, o Estúdio e as Metas ficam dentro do Menu: é ele que acende na barra. O Clube tem botão próprio.
  const navKey = () => document.body.classList.contains('is-member') && ['studio', 'goals'].includes(state.activeView) ? 'menu' : state.activeView;
  const markNav = window.rbMarkNav = (instant = false) => {
    document.querySelectorAll('.app-nav-item[data-view], .mtb-btn[data-view]').forEach(btn => btn.classList.toggle('is-active', btn.dataset.view === navKey()));
    requestAnimationFrame(() => positionMobileTabIndicator(instant));
  };
  function positionMobileTabIndicator(instant = false) {
    if (!mobileTabBar || !mtbIndicator || window.innerWidth > 960) return;
    const activeBtn = mobileTabBar.querySelector(`.mtb-btn[data-view="${navKey()}"]`);
    if (!activeBtn) return;
    const btns = [...mobileTabBar.querySelectorAll('.mtb-btn')].filter(b => getComputedStyle(b).display !== 'none');
    const pad = 6, full = document.documentElement.clientWidth - 2 * mobileTabBar.offsetLeft - 2 - 2 * pad, btnW = full / btns.length; // 2 = bordas
    const w = Math.min(54, Math.max(40, btnW - 14));
    const x = pad + btnW * btns.indexOf(activeBtn) + (btnW - w) / 2;
    mtbIndicator.style.transition = instant ? 'none' : 'transform 0.26s var(--ease), width 0.26s var(--ease), opacity 0.2s';
    mtbIndicator.style.width = `${w}px`;
    mtbIndicator.style.transform = `translate3d(${x}px, 0, 0)`;
    if (instant) void mtbIndicator.offsetWidth;
  }

  function refreshStudioProjectUI() {
    const hasProject = Boolean(state.stats && state.booksAll.length > 0);
    studioEmptyState.classList.toggle('hidden', hasProject);
    studioGrid.classList.toggle('hidden', !hasProject);

    if (sidebarStudioBadge) sidebarStudioBadge.classList.toggle('hidden', !hasProject);
    if (mtbStudioDot) mtbStudioDot.classList.toggle('hidden', !hasProject);
    if (topbarProjectChip) topbarProjectChip.classList.toggle('hidden', !hasProject || state.activeView === 'studio');

    if (hasProject && state.stats) {
      const label = state.occasion === 'single'
        ? (state.stats.singleBook?.title || 'Livro Único')
        : (state.stats.periodShort || 'Retrospectiva');
      if (topbarProjectLabel) topbarProjectLabel.textContent = label;
    }
    document.getElementById('menuStudioText').textContent = hasProject ? 'Continue a arte que está aberta' : 'Transforme suas leituras em Stories e adesivos';
  }

  // Galeria de modelos: com uma arte aberta no Estúdio ela fica recolhida até a pessoa pedir.
  const openVitrine = () => document.getElementById('vitrine').classList.add('is-open');
  document.getElementById('vitrineAbrir').addEventListener('click', openVitrine);

  function switchAppView(viewKey, opts = {}) {
    // Buscar e sortear livro acontecem dentro do cartão do Menu (só para quem entrou na conta).
    const box = { books: 'find', lucky: 'lucky' }[viewKey];
    if (box) viewKey = 'menu';
    // A Galeria de modelos agora fica dentro do Estúdio, abaixo da criação.
    const toGallery = viewKey === 'gallery';
    if (toGallery) viewKey = 'studio';
    // Feed, Menu, Foco e Clube são de quem tem conta: sem login, volta para a página inicial.
    if (['feed', 'menu', 'goals', 'focus', 'club'].includes(viewKey) && !document.body.classList.contains('is-member')) viewKey = 'home';
    if (!viewEls[viewKey]) viewKey = 'home';
    state.activeView = viewKey;
    if (viewKey === 'home' || toGallery) ensureLandingDemos();

    Object.entries(viewEls).forEach(([k, el]) => {
      if (el) el.classList.toggle('hidden', k !== viewKey);
    });

    markNav(Boolean(opts.instant));
    if (viewKey === 'about' && window.rbRenderProfile) window.rbRenderProfile();
    if (viewKey === 'feed' && window.rbFeedShow) window.rbFeedShow();
    if (viewKey === 'menu') window.rbMenuFan?.();
    if (viewKey === 'focus') window.rbShowFocus?.();
    if (viewKey === 'club') window.rbShowClub?.();

    const meta = VIEW_META[viewKey] || VIEW_META.home;
    if (topbarTitle) topbarTitle.textContent = meta.title;
    if (topbarSubtitle) topbarSubtitle.textContent = meta.sub;
    document.body.dataset.view = viewKey;
    const mLT = document.getElementById('mLargeTitle'), mLS = document.getElementById('mLargeSub');
    if (mLT) mLT.textContent = meta.title;
    if (mLS) mLS.textContent = meta.sub;

    window.rbSyncTheme?.(); // cores da pessoa só enquanto o perfil dela está aberto (app-2)
    window.rbSyncUrl?.(); // endereço da página ou do perfil aberto (app-2)

    refreshStudioProjectUI();

    if (viewKey === 'home' && window.__rbResizeGf) {
      requestAnimationFrame(() => {
        window.__rbResizeGf();
        if (typeof renderIntroFanCanvases === 'function') renderIntroFanCanvases();
        if (typeof renderHomeStickerCanvases === 'function') renderHomeStickerCanvases();
      });
    }
    if (viewKey === 'studio' && state.stats) {
      requestAnimationFrame(() => {
        if (typeof renderAllThumbnails === 'function') renderAllThumbnails();
        if (typeof renderMainStory === 'function') renderMainStory();
      });
    }

    if (box && viewKey === 'menu') openMenuBox(box);
    if (viewKey === 'goals') window.rbGoals?.show(); else if (viewKey === 'menu') window.rbGoals?.paint();
    if (toGallery) { openVitrine(); requestAnimationFrame(() => document.getElementById('vitrine')?.scrollIntoView()); }
    else if (!opts.keepScroll) {
      try { window.scrollTo({ top: 0, left: 0, behavior: 'instant' }); } catch (_) { window.scrollTo(0, 0); }
    }
    scheduleScrollSync();
  }

  if (appSidebar) {
    appSidebar.querySelectorAll('.app-nav-item[data-view]').forEach(btn => {
      btn.addEventListener('click', () => switchAppView(btn.dataset.view));
    });
  }
  document.querySelectorAll('.site-footer [data-goto], #viewHome [data-goto], #viewMenu [data-goto], #viewStudio [data-goto]').forEach(btn => btn.addEventListener('click', () => switchAppView(btn.dataset.goto)));
  // Menu: o cartão cresce e abre uma caixa com a busca ('find') ou o sorteio ('lucky'); '' fecha.
  const menuCard = document.querySelector('.mn-livro'), menuBox = document.getElementById('menuCaixa'), menuFind = document.getElementById('menuFind'), menuLucky = document.getElementById('menuLucky');
  // Buscar no celular: o teclado cobre a metade de baixo da tela, então a caixa vai para o topo, com espaço embaixo para a página poder subir.
  const typing = () => menuCard.dataset.modo === 'find' && innerWidth <= 960 && matchMedia('(pointer: coarse)').matches;
  const boxTop = () => menuBox.getBoundingClientRect().top - (window.visualViewport?.offsetTop || 0) - (innerWidth > 960 ? 84 : 66); // quanto falta para a caixa encostar no topo visível
  const sizeMenuBox = () => { const h = menuCard.dataset.modo ? menuBox.firstElementChild.offsetHeight : 0; menuBox.style.height = `${h}px`; menuCard.closest('.mn').style.paddingBottom = typing() ? `${Math.max(0, innerHeight - 66 - h)}px` : ''; if (matchMedia('(prefers-reduced-motion: reduce)').matches) followMenuBox(); };
  new ResizeObserver(sizeMenuBox).observe(menuBox.firstElementChild); // capa, resultados e câmera mudam a altura: a caixa acompanha
  function openMenuBox(mode) {
    menuCard.dataset.modo = mode; menuBox.inert = !mode;
    menuFind.setAttribute('aria-expanded', mode === 'find'); menuLucky.setAttribute('aria-expanded', mode === 'lucky');
    document.getElementById('rbfSearch').classList.remove('is-scan'); // desliga a câmera (app-8)
    if (mode) {
      document.getElementById('menuBusca').hidden = mode !== 'find'; document.getElementById('menuSorte').hidden = mode !== 'lucky';
      document.getElementById('menuCaixaTitulo').textContent = mode === 'find' ? 'Digite ou leia o código do livro' : 'Deixe a sorte escolher';
    }
    sizeMenuBox();
    if (mode === 'find') document.getElementById('rbfQ').focus({ preventScroll: true });
    if (mode === 'lucky') drawRandomPortugueseBook();
  }
  menuLucky.addEventListener('click', () => openMenuBox('lucky'));
  menuFind.addEventListener('click', () => openMenuBox('find'));
  document.getElementById('menuFechar').addEventListener('click', () => { const from = menuCard.dataset.modo === 'find' ? menuFind : menuLucky; openMenuBox(''); from.focus({ preventScroll: true }); });
  // Enquanto a caixa cresce, a página desce junto até aparecer tudo, sem esconder o topo da caixa.
  let following = 0;
  function followMenuBox() {
    if (!menuCard.dataset.modo) return;
    const top = typing() ? boxTop() : Math.min(menuCard.getBoundingClientRect().bottom + 100 - innerHeight, boxTop());
    if (top > 0) window.scrollBy({ top, behavior: 'instant' });
  }
  const stopFollow = e => { if (e.target === menuBox && e.propertyName === 'height') { cancelAnimationFrame(following); if (e.type === 'transitionend') followMenuBox(); } };
  menuBox.addEventListener('transitionrun', e => {
    if (e.target !== menuBox || e.propertyName !== 'height') return;
    cancelAnimationFrame(following);
    const step = () => { followMenuBox(); following = requestAnimationFrame(step); };
    step();
  });
  menuBox.addEventListener('transitionend', stopFollow); menuBox.addEventListener('transitioncancel', stopFollow);
  // O teclado abriu com o campo em uso: confere de novo, porque o iPhone também empurra a tela por conta própria.
  window.visualViewport?.addEventListener('resize', () => { if (typing() && document.activeElement?.id === 'rbfQ') { sizeMenuBox(); window.scrollBy({ top: boxTop(), behavior: 'smooth' }); } });
  if (mobileTabBar) {
    mobileTabBar.querySelectorAll('.mtb-btn[data-view]').forEach(btn => {
      btn.addEventListener('click', () => switchAppView(btn.dataset.view));
    });
  }
  const startView = () => document.body.classList.contains('is-member') ? 'feed' : 'home';
  window.rbStartView = () => switchAppView(startView());
  // Cada página tem o seu link. "/" é a tela inicial de cada um: o Feed para quem entrou, o Início para visitantes. Perfis (/@usuario): app-2.
  const PAGE_PATHS = { feed: '/feed', menu: '/menu', goals: '/metas', books: '/livros', focus: '/foco', club: '/clube', studio: '/estudio', gallery: '/galeria', about: '/perfil', sobre: '/sobre', home: '/inicio' };
  const viewInUrl = () => { const p = window.location.pathname.toLowerCase().replace(/\/+$/, ''); return Object.keys(PAGE_PATHS).find(k => PAGE_PATHS[k] === p) || startView(); };
  window.rbPagePath = view => view === 'home' && startView() === 'home' ? '/' : PAGE_PATHS[view] || '/';
  window.rbOpenPageInUrl = () => { if (viewInUrl() !== state.activeView) switchAppView(viewInUrl()); };
  if (sidebarBrandBtn) sidebarBrandBtn.addEventListener('click', (e) => { e.preventDefault(); switchAppView(startView()); });
  if (topbarBrandBtn) topbarBrandBtn.addEventListener('click', (e) => { e.preventDefault(); switchAppView(startView()); });
  if (topbarProjectChip) topbarProjectChip.addEventListener('click', () => switchAppView('studio'));

  if (launchMaratonaBtn) launchMaratonaBtn.addEventListener('click', () => openStudioUploadModal('maratona'));
  if (launchGenericBtn) launchGenericBtn.addEventListener('click', () => openStudioUploadModal('generic'));
  if (launchSingleBtn) launchSingleBtn.addEventListener('click', () => openStudioUploadModal('single-search'));
  if (homeGoGalleryBtn) homeGoGalleryBtn.addEventListener('click', () => switchAppView('gallery'));
  if (homeGoLuckyBtn) homeGoLuckyBtn.addEventListener('click', () => switchAppView('lucky'));
  if (homeStickerPreview0) {
    homeStickerPreview0.addEventListener('click', () => openTemplatePreviewModal('sticker', 0));
    homeStickerPreview0.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openTemplatePreviewModal('sticker', 0); } });
  }
  if (homeStickerPreview1) {
    homeStickerPreview1.addEventListener('click', () => openTemplatePreviewModal('sticker', 7));
    homeStickerPreview1.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openTemplatePreviewModal('sticker', 7); } });
  }
  if (emptyOpenStudioBtn) emptyOpenStudioBtn.addEventListener('click', () => openStudioUploadModal());
  document.querySelectorAll('.rbs-acc').forEach(b => b.addEventListener('click', () => loadAccountInStudio(b.dataset.acc)));

  if (copyInstaBtn) {
    copyInstaBtn.addEventListener('click', async () => {
      const handle = '@retrobook.app';
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) await navigator.clipboard.writeText(handle);
        else {
          const ta = document.createElement('textarea'); ta.value = handle; ta.style.position = 'fixed'; ta.style.opacity = '0';
          document.body.appendChild(ta); ta.select(); document.execCommand('copy'); document.body.removeChild(ta);
        }
        copyInstaBtn.textContent = 'Copiado: @retrobook.app ✓';
      } catch (_) { copyInstaBtn.textContent = '@retrobook.app'; }
      setTimeout(() => { copyInstaBtn.textContent = 'Copiar @retrobook.app'; }, 2400);
    });
  }

  [downloadApkBtn, heroApkBtn, topbarApkBtn, sidebarApkBtn].forEach(el => {
    if (!el) return;
    el.href = APK_CONFIG.url;
    el.download = APK_CONFIG.filename;
  });
  if (apkVersionTag) apkVersionTag.textContent = `Android ${APK_CONFIG.version} • arquivo .apk`;
  if (downloadApkBtn) {
    downloadApkBtn.addEventListener('click', (e) => {
      if (!APK_CONFIG.url || APK_CONFIG.url.includes('SEU-USUARIO') || APK_CONFIG.url.includes('SEU-REPOSITORIO')) {
        e.preventDefault();
        apkDownloadFeedback.textContent = 'Configure a URL do APK em APK_CONFIG no código.';
        apkDownloadFeedback.classList.add('warn'); apkDownloadFeedback.classList.remove('hidden'); return;
      }
      apkDownloadFeedback.textContent = 'Download iniciado! Confira a barra de downloads do seu dispositivo.';
      apkDownloadFeedback.classList.remove('warn'); apkDownloadFeedback.classList.remove('hidden');
      setTimeout(() => apkDownloadFeedback.classList.add('hidden'), 4500);
    });
  }
  if (heroApkBtn) {
    heroApkBtn.addEventListener('click', (e) => {
      if (!APK_CONFIG.url || APK_CONFIG.url.includes('SEU-USUARIO') || APK_CONFIG.url.includes('SEU-REPOSITORIO')) { e.preventDefault(); return; }
      const labelSpan = heroApkBtn.querySelector('span');
      if (labelSpan) { labelSpan.textContent = 'Baixando APK...'; setTimeout(() => { labelSpan.textContent = 'Baixar APK'; }, 2800); }
    });
  }

  let savedModalScrollY = null;
  // Importar pelo Perfil: só traz as leituras (perfil e estatísticas). Os modelos só são montados quando a pessoa cria no Estúdio.
  let importToProfile = false;
  let wantedTemplate = null; // modelo escolhido em "Criar o meu" antes de a pessoa trazer os livros: {occasion, index, format}
  window.rbImportForProfile = () => { openStudioUploadModal('maratona'); importToProfile = true; };
  function openStudioUploadModal(preferredMode = null) {
    importToProfile = false; wantedTemplate = null;
    if (preferredMode && typeof setInputSourceMode === 'function') {
      setInputSourceMode(preferredMode);
    }
    if (!studioUploadModal.classList.contains('hidden')) return;
    savedModalScrollY = window.scrollY || document.documentElement.scrollTop || 0;
    studioModalBody.appendChild(uploadCard);
    studioModalBody.scrollTop = 0;
    studioUploadModal.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
    scheduleScrollSync();
  }
  function closeStudioUploadModal(restoreScroll = true) {
    if (studioUploadModal.classList.contains('hidden') && uploadCard.parentElement === uploadCardSlot) return;
    if (uploadCard.parentElement !== uploadCardSlot) uploadCardSlot.appendChild(uploadCard);
    studioUploadModal.classList.add('hidden');
    document.body.style.overflow = '';
    if (restoreScroll && savedModalScrollY !== null) {
      const y = savedModalScrollY; savedModalScrollY = null;
      requestAnimationFrame(() => {
        try { window.scrollTo({ top: y, left: 0, behavior: 'instant' }); } catch (_) { window.scrollTo(0, y); }
        scheduleScrollSync();
      });
    } else { savedModalScrollY = null; scheduleScrollSync(); }
  }
  if (heroOpenStudioBtn) heroOpenStudioBtn.addEventListener('click', () => openStudioUploadModal());
  if (sidebarCreateBtn) sidebarCreateBtn.addEventListener('click', () => openStudioUploadModal());
  if (topbarOpenStudioBtn) topbarOpenStudioBtn.addEventListener('click', () => openStudioUploadModal());
  if (closeStudioModalBtn) closeStudioModalBtn.addEventListener('click', () => closeStudioUploadModal(true));
  if (studioUploadModal) studioUploadModal.addEventListener('click', (e) => { if (e.target === studioUploadModal) closeStudioUploadModal(true); });

  let scrollSyncRaf = null;
  function scheduleScrollSync() {
    if (scrollSyncRaf) return;
    scrollSyncRaf = requestAnimationFrame(() => { scrollSyncRaf = null; syncOnScroll(); });
  }
  // Desfoque do conteúdo atrás da barra de abas do celular: inteiro no topo da página.
  const tabBlur = document.getElementById('mtbBlur'), tabBlurAt = y => Math.max(0, Math.min(1, 1 - y / 160)).toFixed(2);
  function syncOnScroll() {
    const y = window.scrollY || document.documentElement.scrollTop || 0;
    const docEl = document.documentElement;
    const maxScroll = Math.max(1, docEl.scrollHeight - window.innerHeight);
    const progress = maxScroll <= 2 ? 0 : Math.max(0, Math.min(1, y / maxScroll));
    if (scrollProgressFill) scrollProgressFill.style.transform = `scaleX(${progress.toFixed(4)})`;
    document.body.classList.toggle('is-scrolled', y > 24);
    tabBlur?.style.setProperty('opacity', tabBlurAt(y)); // some aos poucos nos primeiros 160px de rolagem
    shrinkTabBar(Math.min(Math.max(0, y), maxScroll), maxScroll); // sem o "elástico" do iPhone nas pontas da página
    positionMobileTabIndicator(); // sem "instant": a rolagem ao trocar de aba não pode cortar o deslize
  }
  // Barra de abas do celular: some ao rolar para baixo; volta ao rolar para cima, no topo e no fim da página.
  let tabBarY = 0;
  function shrinkTabBar(y, end) {
    if (!mobileTabBar) return;
    if (y < 60 || y > end - 4) { tabBarY = y; return mobileTabBar.classList.remove('is-min'); }
    if (Math.abs(y - tabBarY) < 6) return; // soma os passos pequenos, para a rolagem lenta também contar
    mobileTabBar.classList.toggle('is-min', y > tabBarY); tabBarY = y;
  }
  mobileTabBar?.addEventListener('focusin', e => { if (e.target.matches(':focus-visible')) mobileTabBar.classList.remove('is-min'); }); // navegação pelo teclado
  window.addEventListener('scroll', scheduleScrollSync, { passive: true });
  window.addEventListener('resize', () => { scheduleScrollSync(); positionMobileTabIndicator(true); }, { passive: true });

  const formatBytes = (b) => !b ? 'Exemplo aleatório' : b < 1024 ? `${b} B` : b < 1048576 ? `${(b/1024).toFixed(1)} KB` : `${(b/1048576).toFixed(2)} MB`;
  const formatEta = (s) => (s === null || !isFinite(s)) ? 'Calculando tempo...' : s <= 0.4 ? 'Quase pronto' : s < 1.5 ? '~1 segundo restante' : s < 60 ? `~${Math.ceil(s)}s restantes` : `~${Math.floor(s/60)}min ${Math.ceil(s%60)}s`;
  const sleep = (ms) => new Promise(res => setTimeout(res, ms));

  function shuffleArray(arr) {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }
  // ---------- Sorteio pelo gosto da pessoa ----------
  // Uns 40 livros escolhidos na hora pelo servidor a partir do perfil (/api/sorteio). "Sortear outro" tira o próximo; acabou ou a estante mudou, busca outros.
  let luckyPool = { key: '', books: [] };
  async function nextLucky() {
    const key = `${window.rbMe?.handle}|${(window.rbMyBooks?.() || []).length}`;
    if (luckyPool.key !== key || !luckyPool.books.length) {
      const r = await fetch('/api/sorteio', { credentials: 'same-origin' }); if (!r.ok) throw new Error('sorteio');
      luckyPool = { key, books: shuffleArray((await r.json()).books) };
    }
    return luckyPool.books.pop();
  }
  function createRandom2026Books(count = 16) {
    const picked = shuffleArray(PT_LUCKY_CATALOG).slice(0, Math.min(count, PT_LUCKY_CATALOG.length));
    const highlightMonth = Math.floor(Math.random() * 11);
    const ratingsPool = [4, 4.5, 5, 5];
    const books = [];

    picked.forEach((item, idx) => {
      const isReadingNow = idx === picked.length - 1;
      const month = idx < 4 ? highlightMonth : Math.floor(Math.random() * 12);
      const day = 2 + Math.floor(Math.random() * 25);
      const cal = new Date(2026, month, day);
      const formatted = `${String(day).padStart(2, '0')}/${String(month + 1).padStart(2, '0')}/2026`;
      const startDay = Math.max(1, day - (2 + Math.floor(Math.random() * 9)));
      const startFormatted = `${String(startDay).padStart(2, '0')}/${String(month + 1).padStart(2, '0')}/2026`;
      const pair = extractIsbnPair('', item.isbn);
      const pages = Number(item.pages || 240);
      const curPage = isReadingNow ? Math.max(12, Math.round(pages * (0.28 + Math.random() * 0.48))) : 0;

      books.push({
        key: `rand2026::${pair.isbn13 || idx}::${idx}::${Math.random().toString(36).slice(2, 6)}`,
        bookId: '',
        title: item.title,
        hasExplicitTitle: false,
        author: item.author,
        hasExplicitAuthor: false,
        isbn10: pair.isbn10,
        isbn13: pair.isbn13 || item.isbn,
        isbns: pair.list.length ? pair.list : [item.isbn],
        pages,
        hasExplicitPages: false,
        currentPage: curPage,
        days: isReadingNow ? 5 : Math.max(2, day - startDay + 1),
        rating: isReadingNow ? 0 : ratingsPool[Math.floor(Math.random() * ratingsPool.length)],
        status: isReadingNow ? 'currently-reading' : 'read',
        readingState: isReadingNow ? 'reading' : 'finished',
        bookshelves: '',
        explicitGenre: '',
        fallbackGenre: item.genre || 'Literatura & Ficção',
        year: 2026,
        month,
        dayOfWeek: cal.getDay(),
        startDateFormatted: startFormatted,
        dateFormatted: isReadingNow ? '' : formatted
      });
    });

    return { books, highlightMonth };
  }
function getTodayFormatted() {
    const now = new Date();
    return `${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()}`;
  }
  function autoMaskDateInput(inp) {
    const digits = inp.value.replace(/\D/g, '').slice(0, 8);
    let out = digits;
    if (digits.length > 4) out = `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
    else if (digits.length > 2) out = `${digits.slice(0, 2)}/${digits.slice(2)}`;
    if (inp.value !== out) inp.value = out;
  }
  function computeDaysBetweenDates(startStr, endStr) {
    const p1 = parseDateFlexible(startStr), p2 = parseDateFlexible(endStr);
    if (!p1 || !p2) return 0;
    const t1 = Date.UTC(p1.year, p1.month, p1.day), t2 = Date.UTC(p2.year, p2.month, p2.day);
    if (t2 < t1) return 0;
    const diff = Math.round((t2 - t1) / 86400000);
    return diff === 0 ? 1 : diff;
  }
  function getSingleReadingMetrics(b) {
    const isReading = Boolean(b && (b.readingState === 'reading' || (b.readingState === undefined && b.status === 'currently-reading')));
    const totalPages = Math.max(0, Number(b?.pages || 0));
    const rawCur = Math.max(0, Number(b?.currentPage || 0));
    const currentPage = isReading ? (totalPages > 0 ? Math.min(totalPages, rawCur) : rawCur) : totalPages;
    const pct = isReading ? (totalPages > 0 ? Math.min(100, Math.max(0, Math.round((currentPage / totalPages) * 100))) : 0) : 100;
    const startTag = b?.startDateFormatted ? String(b.startDateFormatted).trim() : '';
    const endTag = b?.dateFormatted ? String(b.dateFormatted).trim() : '';
    let days = Number(b?.days || 0);
    if (isReading && startTag) {
      days = computeDaysBetweenDates(startTag, getTodayFormatted());
    } else if (!isReading && startTag && endTag) {
      const calc = computeDaysBetweenDates(startTag, endTag);
      if (calc > 0) days = calc;
    }
    const statusBanner = isReading ? 'LEITURA EM ANDAMENTO' : 'LEITURA CONCLUÍDA';
    const progressText = totalPages > 0 ? `${currentPage.toLocaleString('pt-BR')} / ${totalPages.toLocaleString('pt-BR')}` : `${currentPage.toLocaleString('pt-BR')} págs`;
    return { isReading, totalPages, currentPage, pct, startTag, endTag, days, statusBanner, progressText };
  }

  function updateLoader(percent, stageText, etaSeconds, fileLabel) {
    const pct = Math.max(0, Math.min(100, Math.round(percent)));
    loadingPanel.classList.remove('hidden');
    spinnerDot.style.display = pct >= 100 ? 'none' : 'inline-block';
    loadingPercentText.textContent = `${pct}%`; progressFill.style.width = `${pct}%`;
    loadingStageText.textContent = stageText;
    if (fileLabel) loadingFileMeta.textContent = fileLabel;
    loadingEtaText.textContent = pct >= 100 ? 'Concluído' : formatEta(etaSeconds);
    updateBusyModal(stageText, pct);
  }
  function decodeBufferSmart(buffer) {
    const b = new Uint8Array(buffer, 0, Math.min(2, buffer.byteLength));
    if (b[0] === 0xFF && b[1] === 0xFE) return new TextDecoder('utf-16le').decode(buffer); // "Texto Unicode" do Excel
    if (b[0] === 0xFE && b[1] === 0xFF) return new TextDecoder('utf-16be').decode(buffer);
    const utf8 = new TextDecoder('utf-8', { fatal: false }).decode(buffer);
    if (utf8.includes('\uFFFD')) { try { return new TextDecoder('windows-1252').decode(buffer); } catch (_) { return utf8; } }
    return utf8;
  }
  // Erro da importação: o que aconteceu e o que fazer. `help` é texto nosso; o que vem do arquivo passa por escapeHtml antes.
  function showImportError(title, help) {
    loadingPanel.classList.add('hidden');
    errorBox.innerHTML = `<strong>${title}</strong><br>${help}`; errorBox.classList.remove('hidden');
    errorBox.scrollIntoView({ block: 'nearest' });
  }
  const SAVE_AS_CSV = 'No Excel: Arquivo → Salvar como → CSV. No Google Planilhas: Arquivo → Fazer download → CSV. Depois envie o arquivo novo.';
  // Arquivo que não é uma lista em texto: devolve [título, ajuda], ou null se dá para tentar ler.
  function wrongFileType(buffer, name) {
    const b = new Uint8Array(buffer, 0, Math.min(1024, buffer.byteLength)), starts = (...sig) => sig.every((v, i) => b[i] === v);
    if (!b.length) return ['Este arquivo está vazio.', 'Exporte sua lista de novo e envie o arquivo novo.'];
    if (starts(0x50, 0x4B) && /\.zip$/i.test(name)) return ['Este arquivo está compactado (.zip).', 'Abra o .zip e envie o arquivo CSV que está dentro dele.'];
    if (starts(0x50, 0x4B) && /\.numbers$/i.test(name)) return ['Esta é uma planilha do Numbers, não um CSV.', 'No Numbers: Arquivo → Exportar para → CSV. Depois envie o arquivo novo.'];
    if ((starts(0x50, 0x4B) && !/\.(docx|pptx|epub)$/i.test(name)) || (starts(0xD0, 0xCF, 0x11, 0xE0) && /\.xls$/i.test(name))) return ['Esta é uma planilha do Excel, não um CSV.', SAVE_AS_CSV];
    if (starts(0x25, 0x50, 0x44, 0x46)) return ['Este arquivo é um PDF, não um CSV.', 'Envie a lista em CSV, ou preencha a planilha modelo.'];
    if (!starts(0xFF, 0xFE) && !starts(0xFE, 0xFF) && b.includes(0)) return ['Este arquivo não é uma lista em CSV.', 'Pode ser uma foto ou outro tipo de documento. Escolha um arquivo que termine em .csv.'];
    return null;
  }
  async function processFileWithProgress(file) {
    errorBox.classList.add('hidden');
    const startTime = performance.now(), fileLabel = `${file.name} (${formatBytes(file.size)})`;
    showBusyModal('Importando sua estante...', `Lendo ${file.name}...`, 8);
    updateLoader(4, 'Iniciando leitura do CSV...', 1.2, fileLabel);
    try {
      const buffer = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onprogress = (ev) => {
          if (ev.lengthComputable && ev.total > 0) {
            const pct = 5 + (ev.loaded / ev.total) * 25, elapsed = (performance.now() - startTime) / 1000;
            updateLoader(pct, 'Lendo arquivo...', ((ev.total - ev.loaded) / Math.max(ev.loaded / Math.max(elapsed, 0.05), 1)) + 0.8, fileLabel);
          }
        };
        reader.onload = (ev) => resolve(ev.target.result);
        reader.onerror = () => reject(new Error('Não foi possível ler o arquivo selecionado.'));
        reader.readAsArrayBuffer(file);
      });
      const wrong = wrongFileType(buffer, file.name);
      if (wrong) { hideBusyModal(); showImportError(...wrong); return; }
      await processRawTextWithProgress(decodeBufferSmart(buffer), fileLabel, startTime, 32);
    } catch (err) {
      console.error(err); hideBusyModal();
      showImportError('Não conseguimos abrir este arquivo.', 'Confira se ele está salvo no aparelho (e não só na nuvem) e envie de novo.');
    }
  }

  function cleanIsbnToken(val) { return val ? String(val).replace(/^=+/, '').replace(/["'\s-]/g, '').toUpperCase().replace(/[^0-9X]/g, '') : ''; }
  function isbn10To13(isbn10) {
    if (!/^\d{9}[\dX]$/.test(isbn10)) return '';
    const body = '978' + isbn10.slice(0, 9); let sum = 0;
    for (let i = 0; i < 12; i++) sum += Number(body[i]) * (i % 2 === 0 ? 1 : 3);
    return body + String((10 - (sum % 10)) % 10);
  }
  function isbn13To10(isbn13) {
    if (!/^978\d{10}$/.test(isbn13)) return '';
    const body = isbn13.slice(3, 12); let sum = 0;
    for (let i = 0; i < 9; i++) sum += Number(body[i]) * (10 - i);
    const rem = (11 - (sum % 11)) % 11;
    return body + (rem === 10 ? 'X' : String(rem));
  }
  function extractIsbnPair(raw10, raw13) {
    let i10 = cleanIsbnToken(raw10), i13 = cleanIsbnToken(raw13);
    if (i10.length === 13 && !i13) { i13 = i10; i10 = ''; }
    if (i13.length === 10 && !i10) { i10 = i13; i13 = ''; }
    if (!i13 && i10.length === 10) i13 = isbn10To13(i10);
    if (!i10 && i13.length === 13) i10 = isbn13To10(i13);
    return { isbn10: i10, isbn13: i13, list: [...new Set([i13, i10].filter(Boolean))] };
  }
  function detectDelimiter(headerLine) {
    const c = (headerLine.match(/,/g) || []).length, s = (headerLine.match(/;/g) || []).length, t = (headerLine.match(/\t/g) || []).length;
    return (t > c && t > s) ? '\t' : (s > c ? ';' : ',');
  }
  function parseRawCSV(rawText) {
    let text = rawText.replace(/^\uFEFF/, '').trim();
    if (!text) return { headers: [], rows: [] };
    let forced = null;
    const sepMatch = text.match(/^sep=(.)\r?\n/i);
    if (sepMatch) { forced = sepMatch[1]; text = text.slice(sepMatch[0].length).trim(); }
    const delimiter = forced || detectDelimiter(text.split(/\r?\n/)[0] || '');
    const rows = []; let row = [], val = '', inQuotes = false, quoteAt = 0;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i], next = text[i + 1];
      if (ch === '"') { if (inQuotes && next === '"') { val += '"'; i++; } else { inQuotes = !inQuotes; quoteAt = i; } }
      else if (ch === delimiter && !inQuotes) { row.push(val.trim()); val = ''; }
      else if ((ch === '\n' || ch === '\r') && !inQuotes) { if (ch === '\r' && next === '\n') i++; row.push(val.trim()); if (row.some(x => x !== '')) rows.push(row); row = []; val = ''; }
      else val += ch;
    }
    if (val.length > 0 || row.length > 0) { row.push(val.trim()); if (row.some(x => x !== '')) rows.push(row); }
    // Aspa sem par que engoliu as linhas seguintes: os livros dali em diante sumiriam sem aviso.
    const openQuoteLine = inQuotes && text.indexOf('\n', quoteAt) > 0 ? text.slice(0, quoteAt).split('\n').length + (sepMatch ? 1 : 0) : 0;
    return rows.length < 2 ? { headers: [], rows: [], openQuoteLine } : { headers: rows[0], rows: rows.slice(1), openQuoteLine };
  }
  function norm(str) { return String(str || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, ''); }
  function autoMapColumns(headers) {
    const all = headers.map(norm), isReview = h => /resenha|review/.test(h);
    const review = all.findIndex(h => isReview(h) && !/data|date|nota|rating|titulo|title|link|url|spoiler|total|count|likes|curtidas/.test(h)), reviewDate = all.findIndex(h => isReview(h) && /data|date/.test(h));
    const nh = all.map((h, i) => i === review || i === reviewDate ? '' : h); // "Data da resenha" não é a data da leitura
    const find = (patterns) => {
      for (const p of patterns) { const idx = nh.findIndex(h => h === p); if (idx !== -1) return idx; }
      for (const p of patterns) { const idx = nh.findIndex(h => h.includes(p)); if (idx !== -1) return idx; }
      return -1;
    };
    const dateAdded = find(['dateadded', 'datainicio', 'datadeinicio', 'datacadastro', 'datadecadastro', 'iniciodaleitura', 'startdate', 'datestarted']);
    let dateRead = find(['dateread', 'historicoem', 'dataleitura', 'datadeleitura', 'datadaleitura', 'datatermino', 'datadetermino', 'datafim', 'datadefim', 'dataconclusao', 'datadeconclusao', 'terminodaleitura', 'lidoem', 'enddate', 'datefinished']);
    if (dateRead < 0) dateRead = nh.findIndex((h, i) => i !== dateAdded && /data|date/.test(h)); // coluna só "Data"; a de início não serve
    return {
      bookId: find(['bookid', 'edicaoid', 'editionid']), title: find(['title', 'titulo', 'livro', 'nomedolivro', 'book', 'obra']),
      author: find(['autorretrobook', 'author', 'autor', 'autores', 'escritor']), isbn13: find(['isbn13', 'ean']), isbn: find(['isbn', 'isbn10']),
      pages: find(['numberofpages', 'paginaslidas', 'lidas', 'paginas', 'pages']),
      dateRead, dateAdded, rating: find(['notaretrobook', 'myrating', 'nota', 'avaliacao', 'rating']),
      series: find(['series', 'serie', 'saga', 'colecao']), exclusiveShelf: find(['exclusiveshelf', 'status', 'situacao', 'estado']), bookshelves: find(['bookshelves', 'estante', 'estantes']), owned: nh.indexOf('tenho'),
      genre: find(['genero', 'generos', 'categoria', 'categorias', 'genre']), readCount: find(['readcount']),
      curPage: find(['paginaatual', 'currentpage', 'paginaslidas', 'paginalida', 'lidoate', 'progresso', 'progress', 'porcentagem', 'percentual']), review, reviewDate, skoobPosts: nh.indexOf('postsdoskoob')
    };
  }
  // Resenha do CSV: o Goodreads e extensões do Skoob mandam HTML. Fica só o texto, com as quebras de linha, até o limite do RetroBook.
  const REVIEW_MAX = 2000;
  function cleanReview(raw) {
    const s = String(raw || '').replace(/<br\s*\/?>|<\/p>/gi, '\n').replace(/<\/?[a-z][^>]*>/gi, '')
      .replace(/&nbsp;/g, ' ').replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')
      .replace(/\r\n?/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
    if (s.length <= REVIEW_MAX) return { text: s, cut: false };
    return { text: `${s.slice(0, REVIEW_MAX - 1).replace(/\s+\S*$/, '')}…`, cut: true };
  }
  // Coluna "Posts do Skoob", que só o arquivo da nossa extensão tem: comentários do histórico e citações do livro.
  function parseSkoobPosts(raw) {
    let list; try { list = JSON.parse(raw); } catch { return []; }
    return (Array.isArray(list) ? list : []).filter(p => p && p.id && p.texto && p.data).map(p => ({ id: String(p.id), kind: p.tipo === 'citacao' ? 'citation' : 'talk', page: p.pagina || null, body: cleanReview(p.texto).text, date: String(p.data).split('/').reverse().join('-') }));
  }
  // Dias de leitura do histórico do Skoob, do mais antigo para o mais novo: [{date, page}].
  function parseSkoobDays(raw) {
    let list; try { list = JSON.parse(raw); } catch { return []; }
    return (Array.isArray(list) ? list : []).filter(p => p && p.tipo === 'historico' && p.data).map(p => ({ date: String(p.data).split('/').reverse().join('-'), page: p.pagina || 0 }));
  }
  function parseDateFlexible(str) {
    if (!str) return null;
    const raw = str.trim(); if (!raw) return null;
    if (/(Z|[+-]\d{2}:?\d{2})$/i.test(raw)) {
      const d = new Date(raw);
      if (!isNaN(d.getTime())) {
        try {
          const parts = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(d);
          const getP = (t) => Number(parts.find(p => p.type === t)?.value || 0);
          const y = getP('year'), m = getP('month') - 1, day = getP('day'), cal = new Date(y, m, day);
          return { year: y, month: m, day, dayOfWeek: cal.getDay(), formatted: `${String(day).padStart(2,'0')}/${String(m+1).padStart(2,'0')}/${y}` };
        } catch (_) {}
      }
    }
    const dp = raw.split(/[T ]/)[0]; let y, m, day;
    let mt = dp.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/);
    if (mt) { y = Number(mt[1]); m = Number(mt[2]) - 1; day = Number(mt[3]); }
    else {
      mt = dp.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/);
      if (mt) { const a = Number(mt[1]), b = Number(mt[2]); y = Number(mt[3]); if (b > 12) { m = a - 1; day = b; } else { day = a; m = b - 1; } }
    }
    if (y !== undefined && m >= 0 && m <= 11 && day >= 1 && day <= 31) {
      const cal = new Date(y, m, day);
      if (!isNaN(cal.getTime())) return { year: y, month: m, day, dayOfWeek: cal.getDay(), formatted: `${String(day).padStart(2,'0')}/${String(m+1).padStart(2,'0')}/${y}` };
    }
    return null;
  }
  function classifyShelfStatus(exRaw, bsRaw, readCount, dateReadObj) {
    const ex = norm(exRaw), bs = norm(bsRaw);
    if (ex === 'read' || ex === 'finished' || ex.includes('lido') || ex.includes('conclu') || readCount > 0) {
      if (!ex.includes('queroler') && !ex.includes('toread') && !ex.includes('naolido')) return 'read';
    }
    if (ex.includes('currentlyreading') || ['lendo', 'relendo', 'reading', 'rereading'].includes(ex)) return 'currently-reading';
    if (ex.includes('didnotfinish') || ex.includes('dnf') || bs.includes('desist') || ex.includes('abandon')) return 'dnf';
    if (bs.includes('naolido') || bs.includes('meuslivros')) return 'owned'; // tem o livro e ainda não leu: Meus livros
    if (ex.includes('toread') || ex.includes('queroler')) return 'to-read'; // lista Quero ler
    return dateReadObj ? 'read' : 'owned';
  }
  function inferFallbackGenre(title, bookshelves) {
    const t = norm(title + ' ' + bookshelves);
    if (/batman|coringa|spawn|homemaranha|starwars|berserk|sakamoto|vol\d/.test(t)) return 'HQ & Mangá';
    if (/domcasmurro|frankenstein|metamorfose|noitesbrancas|mortedeivan|miseraveis|cortico|crimeecastigo|ahoradaestrela|pequenoprincipe|vidassecas|doriangray/.test(t)) return 'Clássicos';
    if (/diariodeannefrank|quartodedespejo/.test(t)) return 'Biografia & Memórias';
    if (/itacoisa|psicose|colecionador|pacientesilenciosa/.test(t)) return 'Suspense & Terror';
    if (/sombradovento/.test(t)) return 'Mistério & Policial';
    if (/principecruel|reiperverso|hobbit|harrypotter|percyjackson/.test(t)) return 'Fantasia';
    if (/jogosvorazes|emchamas|^aesperanca|cantigadospassaros|amanhecernacolheita|1984/.test(t)) return 'Distopia';
    if (/duna|mochileiro/.test(t)) return 'Ficção Científica';
    if (/mentirosos|culpaedasestrelas/.test(t)) return 'Jovem Adulto';
    return ''; // sem certeza, a arte mostra outro dado em vez de inventar um gênero
  }
  function parseRowsToBooks(rows, colMapOverride = null) {
    const cm = { ...(colMapOverride || state.colMap) }, list = [];
    if (cm.curPage == null || cm.curPage === cm.pages) cm.curPage = -1; // só "Páginas lidas" = total do livro (jeito antigo)
    for (let idx = 0; idx < rows.length; idx++) {
      const r = rows[idx], get = (c) => (c >= 0 && r[c] !== undefined ? r[c].trim() : '');
      const title = get(cm.title), bookId = get(cm.bookId), isbnPair = extractIsbnPair(get(cm.isbn), get(cm.isbn13));
      if (!title && !bookId && !isbnPair.list.length) continue;
      const author = get(cm.author) || 'Autor Desconhecido';
      let pages = parseInt(get(cm.pages).replace(/[^\d]/g, ''), 10) || 0;
      // Progresso da leitura atual: "45%", "150" ou "150/300"
      const cpRaw = get(cm.curPage), cpOf = /^(\d+)\s*(?:\/|de)\s*(\d+)/i.exec(cpRaw);
      let curPage = 0, progressPct = null;
      if (/%/.test(cpRaw)) progressPct = Math.min(100, parseFloat(cpRaw.replace(',', '.')) || 0);
      else if (cpOf) { curPage = +cpOf[1]; if (!pages) pages = +cpOf[2]; }
      else curPage = parseInt(cpRaw.replace(/[^\d]/g, ''), 10) || 0;
      const readCount = parseInt(get(cm.readCount).replace(/[^\d]/g, ''), 10) || 0;
      const dateReadObj = parseDateFlexible(get(cm.dateRead)), dateAddedObj = parseDateFlexible(get(cm.dateAdded));
      const eff = dateReadObj || dateAddedObj;
      const status = classifyShelfStatus(get(cm.exclusiveShelf), get(cm.bookshelves), readCount, dateReadObj);
      let rating = parseFloat(get(cm.rating).replace(',', '.').replace(/[^\d.]/g, '')) || 0;
      if (rating > 5) rating = Math.min(5, rating / 2);
      const startDateFormatted = dateAddedObj ? dateAddedObj.formatted : '';
      const dateFormatted = dateReadObj ? dateReadObj.formatted : (status === 'read' && eff ? eff.formatted : '');
      const review = cleanReview(get(cm.review ?? -1));
      const days = (startDateFormatted && dateFormatted) ? computeDaysBetweenDates(startDateFormatted, dateFormatted) : 0;
      list.push({
        key: `${norm(title || isbnPair.isbn13 || isbnPair.isbn10)}::${norm(author)}::${idx}`,
        bookId, title: title || (isbnPair.isbn13 ? `ISBN ${isbnPair.isbn13}` : `Edição #${bookId}`),
        hasExplicitTitle: Boolean(title), author, hasExplicitAuthor: Boolean(get(cm.author)),
        isbn10: isbnPair.isbn10, isbn13: isbnPair.isbn13, isbns: isbnPair.list,
        pages, hasExplicitPages: pages > 0, currentPage: curPage, progressPct, hasCsvProgress: progressPct != null || curPage > 0, days, rating, status,
        owned: /^(sim|s|x|1|true|yes)$/.test(norm(get(cm.owned ?? -1))), // "Quero ler" que a pessoa já tem entra nas duas listas
        readingState: status === 'currently-reading' ? 'reading' : 'finished',
        bookshelves: get(cm.bookshelves), explicitGenre: get(cm.genre), series: get(cm.series),
        yearFromStart: Boolean(!dateReadObj && eff), // sem data de término, o ano vem da data de início ou cadastro
        year: eff ? eff.year : null, month: eff ? eff.month : 0, dayOfWeek: eff ? eff.dayOfWeek : null,
        startDateFormatted, dateFormatted,
        review: review.text, reviewCut: review.cut, reviewDate: parseDateFlexible(get(cm.reviewDate ?? -1))?.formatted || '',
        fromSkoob: cm.skoobPosts >= 0, posts: parseSkoobPosts(get(cm.skoobPosts ?? -1)), readLog: parseSkoobDays(get(cm.skoobPosts ?? -1))
      });
    }
    return list;
  }
  function translateGenre(rawGenre) {
    if (!rawGenre) return '';
    for (const [regex, pt] of GENRE_TRANSLATIONS) { if (regex.test(rawGenre)) return pt; }
    return rawGenre.split('/')[0].trim();
  }
  async function loadCorsImage(url) {
    if (!url) return null;
    const httpsUrl = url.replace(/^http:\/\//i, 'https://').replace(/^https:\/\/assets\.hardcover\.app(\/[^?]+).*$/, (_, p) => `/api/cover?hc=${encodeURIComponent(p)}`);
    if (httpsUrl.startsWith('data:') || httpsUrl.startsWith('blob:')) {
      return new Promise((resolve) => {
        const img = new Image();
        img.onload = () => resolve(img.naturalWidth > 10 ? img : null);
        img.onerror = () => resolve(null);
        img.src = httpsUrl;
      });
    }
    try {
      const ctrl = new AbortController(), timer = setTimeout(() => ctrl.abort(), 5000);
      // no-referrer: o Imgur recusa (403) pedidos com referer de alguns sites, como o teste local.
      const res = await fetch(httpsUrl, { mode: 'cors', credentials: 'omit', cache: 'no-store', referrerPolicy: 'no-referrer', signal: ctrl.signal });
      clearTimeout(timer);
      if (res.status === 404) return null; // a capa não existe: tentar de novo pela tag de imagem só gastaria tempo
      if (res.ok) {
        const blob = await res.blob();
        if (blob && blob.size > 100) {
          const objUrl = URL.createObjectURL(blob);
          const loaded = await new Promise((resolve) => {
            const img = new Image();
            img.onload = () => resolve(img.naturalWidth > 10 ? img : null);
            img.onerror = () => resolve(null);
            img.src = objUrl;
          });
          if (loaded) return loaded;
          URL.revokeObjectURL(objUrl);
        }
      }
    } catch (_) {}
    return new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.referrerPolicy = 'no-referrer';
      const timer = setTimeout(() => resolve(null), 4500);
      img.onload = () => { clearTimeout(timer); resolve(img.naturalWidth > 10 && img.naturalHeight > 10 ? img : null); };
      img.onerror = () => { clearTimeout(timer); resolve(null); };
      const sep = httpsUrl.includes('?') ? '&' : '?';
      img.src = `${httpsUrl}${sep}rbcors=1`;
    });
  }

  function getSpecialBookForBook(book) {
    if (!book) return null;
    const isbns = Array.isArray(book.isbns) ? book.isbns : [];
    for (const spec of SPECIAL_BOOKS_CATALOG) { if (isbns.some(code => spec.isbns.includes(code))) return spec; }
    const nt = norm(book.title || '');
    if (nt) { for (const spec of SPECIAL_BOOKS_CATALOG) { if (spec.matchTitle(nt)) return spec; } }
    return null;
  }
  function getSpecialBookForSearchItem(item) {
    if (!item) return null;
    if (item.specialId) return SPECIAL_BOOKS_CATALOG.find(s => s.id === item.specialId) || null;
    return getSpecialBookForBook({ isbns: item.isbns || [], title: item.title || '' });
  }
  // A edição da Nossa Retrospectiva, com Story, carrossel e feed: a de 2026 vale até novembro de 2027; em dezembro de 2027 entra a de 2027.
  const oursEdition = (now = new Date()) => now.getFullYear() - (now.getMonth() === 11 ? 0 : 1);
  // O ano na tela: o escolhido, se já terminou; senão o da edição. Os anos antes da edição têm só o Story.
  const isOursYear = y => Number(y) > 0 && Number(y) <= oursEdition();
  const oursYear = () => (isOursYear(state.selectedYear) ? Number(state.selectedYear) : oursEdition());
  // ---------- Nossa Retrospectiva ----------
  // Parte do visual dos posts do RetroBook: papel creme com manchas de cor, Fraunces com itálico terracota e capas inclinadas.
  // Um fio pontilhado, numa curva só, liga os slides passando por trás das capas e dos cartões, nunca por cima de um texto.
  const OURS_LABEL = { story: 'Story', carousel: 'Carrossel', feed: 'Feed' };
  const oursH = () => state.oursFormat === 'story' ? H : 1350;
  const OC = { bg: '#FAF9F6', edge: '#D3C9BA', ink: '#1F1B18', muted: '#726962', accent: '#B85D3B', sage: '#3F634D', amber: '#D9953B' };
  const OM = 88, OIN = W - OM * 2; // margem e largura útil de cada slide
  const oSerif = (sz, it) => `${it ? 'italic 500' : '600'} ${sz}px "Fraunces", Georgia, serif`;
  const oSans = (sz, w = 500) => `${w} ${sz}px "Inter", system-ui, sans-serif`;
  const oMono = sz => `700 ${sz}px "JetBrains Mono", monospace`;
  const oNum = (n, d = 0) => Number(n).toLocaleString('pt-BR', { maximumFractionDigits: d });
  const oBooks = n => `${oNum(n)} ${n === 1 ? 'livro' : 'livros'}`;
  const oPlain = t => String(t || '').replace(/\*/g, '');

  // O canvas não espera a fonte da página: carrega as do layout uma vez e redesenha.
  const loadOursFonts = () => Promise.all([oSerif(40), oSerif(40, true), oSans(40), oSans(40, 700), oMono(40), '700 40px "Fraunces"', '600 40px "JetBrains Mono"', '600 40px "Plus Jakarta Sans"', '800 40px "Plus Jakarta Sans"', 'italic 600 40px "Fraunces"', oSans(40, 800)].map(f => document.fonts.load(f, 'Aç9★'))).catch(() => {});
  let oursFontsAsked = false;
  function ensureOursFonts() {
    if (oursFontsAsked || !document.fonts?.load) return;
    oursFontsAsked = true;
    loadOursFonts().then(() => { if (state.stats) { renderAllThumbnails(); renderMainStory(); } renderRealShowcaseCanvases(); });
  }
  // A sombra do canvas ignora a escala: sem isto ela sairia 4x maior nas miniaturas.
  function oShadow(c, blur, dy, color) {
    const t = c.getTransform(), k = Math.hypot(t.a, t.b);
    c.shadowColor = color; c.shadowBlur = blur * k; c.shadowOffsetX = 0; c.shadowOffsetY = dy * k;
  }
  // Réguas: OM à esquerda e W - OM à direita. O que encosta nelas é o desenho da letra, sem a folga que a fonte deixa antes e depois.
  function oText(c, text, x, y, font, color, align = 'left', spacing = 0) {
    c.save(); c.font = font; c.fillStyle = color; c.textAlign = align; c.letterSpacing = `${spacing}px`; const m = c.measureText(text);
    c.fillText(text, x + (align === 'left' ? m.actualBoundingBoxLeft : align === 'right' ? -m.actualBoundingBoxRight : 0), y); c.restore(); return m.width;
  }
  const oInk = (c, text, font) => { c.save(); c.font = font; c.textAlign = 'left'; const m = c.measureText(text); c.restore(); return m.actualBoundingBoxLeft + m.actualBoundingBoxRight; };
  // Meia largura de uma capa inclinada: é o que encosta na régua.
  const oHalf = (w, rot) => { const a = Math.abs(rot) * Math.PI / 180; return (w * Math.cos(a) + w * 1.5 * Math.sin(a)) / 2; };
  // Blocos de larguras `ws` de régua a régua: o primeiro encosta na esquerda, o último na direita e o espaço entre eles é igual.
  const oSpread = ws => { const gap = (OIN - ws.reduce((a, b) => a + b, 0)) / Math.max(1, ws.length - 1); let x = OM; return ws.map(w => { const at = x; x += w + gap; return at; }); };
  // Uma linha só: diminui até `min` e, se ainda não couber, corta com reticências.
  function oLine(c, text, x, y, maxW, size, min, fontOf, color, align = 'left') { text = globalThis.rbT ? rbT(text) : text;
    let sz = size, t = String(text || ''); c.save(); c.font = fontOf(sz);
    while (sz > min && c.measureText(t).width > maxW) c.font = fontOf(sz -= 1);
    if (c.measureText(t).width > maxW) { while (t.length > 1 && c.measureText(t + '…').width > maxW) t = t.slice(0, -1).trimEnd(); t += '…'; }
    c.restore(); return oText(c, t, x, y, fontOf(sz), color, align);
  }
  // Texto com destaque entre *asteriscos*: no título vira itálico terracota; no texto, negrito. `top` = topo da 1ª linha; devolve onde terminou.
  function oRich(c, txt, x, top, maxW, size, { title = false, maxLines = 3, align = 'left' } = {}) { txt = globalThis.rbT ? rbT(txt) : txt;
    const lh = title ? 1.02 : 1.45; let sz = size, lines;
    const font = em => title ? oSerif(sz, em) : oSans(sz, em ? 700 : 500);
    let em = false; const words = txt.split(' ').map(w => { if (w.startsWith('*')) em = true; const o = { t: w.replace(/\*/g, ''), em }; if (w.length > 1 && w.indexOf('*', 1) > 0) em = false; return o; });
    c.save(); c.textAlign = 'left';
    for (;; sz -= 2) {
      c.letterSpacing = `${title ? -0.03 * sz : 0}px`; c.font = font(false); const sp = c.measureText(' ').width;
      lines = [[]]; let x0 = 0, tooWide = false;
      for (const w of words) {
        c.font = font(w.em); const ww = c.measureText(w.t).width; if (ww > maxW) tooWide = true;
        if (x0 && x0 + ww > maxW) { lines.push([]); x0 = 0; }
        lines[lines.length - 1].push({ ...w, x: x0, end: x0 + ww }); x0 += ww + sp;
      }
      if ((lines.length <= maxLines && !tooWide) || sz <= 24) break;
    }
    lines.slice(0, maxLines).forEach((l, i) => { c.font = font(l[0].em); const dx = align === 'center' ? -l[l.length - 1].end / 2 : c.measureText(l[0].t).actualBoundingBoxLeft; l.forEach(w => { c.font = font(w.em); c.fillStyle = title ? (w.em ? OC.accent : OC.ink) : (w.em ? OC.ink : OC.muted); c.fillText(w.t, x + dx + w.x, top + sz * 0.82 + i * sz * lh); }); });
    c.restore(); return top + Math.min(lines.length, maxLines) * sz * lh;
  }
  function oBrand(c, x, y, t = OC) {
    drawRetroBookIconGlyph(c, x, y, 42, { boxTop: t.ink, boxBot: t.ink, boxBorder: t.ink, bookFill: t.bg, spineColor: t.ink, bmTop: t.accent, bmBot: t.accent });
    const w = oText(c, 'Retro', x + 54, y + 32, 'italic 600 34px "Fraunces", Georgia, serif', t.ink, 'left', -0.7);
    oText(c, 'Book', x + 56 + w, y + 32, oSans(28, 800), t.ink, 'left', 0.5);
  }
  function oSign(c, x, cy, align = 'left') {
    if (!state.readerName) return;
    c.save(); c.font = oSans(28, 700); const tw = c.measureText(state.readerName).width, av = state.signOn ? 60 : 0; c.restore();
    const x0 = align === 'right' ? x - oInk(c, state.readerName, oSans(28, 700)) - av : x;
    if (av) drawSignAvatar(c, x0, cy, 46);
    oText(c, state.readerName, x0 + av, cy + 10, oSans(28, 700), OC.ink);
  }
  // Capa com centro em (cx, cy). Sem imagem, vira uma capa de cor com o título.
  function oCover(c, b, cx, cy, w, rot = 0, i = 0) {
    const h = w * 1.5, r = w * 0.04; c.save(); c.translate(cx, cy); c.rotate(rot * Math.PI / 180);
    c.save(); oShadow(c, Math.min(40, w * 0.44), Math.min(24, w * 0.26), 'rgba(31,27,24,0.4)'); roundRect(c, -w / 2, -h / 2, w, h, r, [OC.accent, OC.sage, OC.amber, OC.ink][i % 4]); c.restore();
    roundRect(c, -w / 2, -h / 2, w, h, r); c.clip();
    if (b.coverImg) drawImageCover(c, b.coverImg, -w / 2, -h / 2, w, h);
    else {
      c.fillStyle = OC.bg; c.textAlign = 'center'; c.font = oSerif(w * 0.125);
      const ls = getWrappedLines(c, b.title, w * 0.78, 5); ls.forEach((l, k) => c.fillText(l, 0, -h * 0.2 + k * w * 0.145));
      oLine(c, b.author, 0, h * 0.4, w * 0.8, w * 0.07, w * 0.05, z => oSans(z, 600), 'rgba(250,249,246,0.8)', 'center');
    }
    c.fillStyle = 'rgba(0,0,0,0.12)'; c.fillRect(-w / 2, -h / 2, w * 0.025, h);
    c.restore();
  }
  function oPill(c, text, x, y, size, fill, color, align = 'left', font = oSans(size, 700)) { text = globalThis.rbT ? rbT(text) : text;
    c.save(); c.font = font; const w = c.measureText(text).width + size * 1.9, h = size * 2.1, x0 = align === 'center' ? x - w / 2 : x; c.restore();
    roundRect(c, x0, y, w, h, h / 2, fill); oText(c, text, x0 + w / 2, y + h / 2 + size * 0.36, font, color, 'center'); return w;
  }
  // Curva do fio: spline cúbica natural pelos pontos. É uma função de x, então não tem quina, laço nem volta. Devolve y(x).
  function oCurve(P) {
    const n = P.length - 1, h = [], m = Array(n + 1).fill(0), u = [0], z = [0];
    for (let i = 0; i < n; i++) h[i] = P[i + 1][0] - P[i][0];
    for (let i = 1; i < n; i++) {
      const l = 2 * (P[i + 1][0] - P[i - 1][0]) - h[i - 1] * u[i - 1]; u[i] = h[i] / l;
      z[i] = (3 * ((P[i + 1][1] - P[i][1]) / h[i] - (P[i][1] - P[i - 1][1]) / h[i - 1]) - h[i - 1] * z[i - 1]) / l;
    }
    for (let i = n - 1; i > 0; i--) m[i] = z[i] - u[i] * m[i + 1];
    return x => {
      let i = 0; while (i < n - 1 && x > P[i + 1][0]) i++;
      const d = x - P[i][0]; return P[i][1] + d * ((P[i + 1][1] - P[i][1]) / h[i] - h[i] * (m[i + 1] + 2 * m[i]) / 3 + d * (m[i] + d * (m[i + 1] - m[i]) / (3 * h[i])));
    };
  }
  function oThread(c, yAt, x1) {
    c.save(); c.strokeStyle = OC.accent; c.lineWidth = 5; c.lineCap = 'round'; c.setLineDash([2, 16]); c.beginPath(); c.moveTo(-20, yAt(-20));
    for (let x = -14; x <= x1 + 20; x += 6) c.lineTo(x, yAt(x));
    c.stroke(); c.restore();
  }
  let oGrainTile = null;
  function oPaper(c, w, h, auras) {
    c.fillStyle = OC.bg; c.fillRect(0, 0, w, h);
    for (const [x, y, rgb] of auras) {
      const g = c.createRadialGradient(0, 0, 0, 0, 0, 900); g.addColorStop(0, `rgba(${rgb},0.2)`); g.addColorStop(1, `rgba(${rgb},0)`);
      c.save(); c.translate(x, y); c.scale(1, 0.8); c.fillStyle = g; c.fillRect(-900, -900, 1800, 1800); c.restore();
    }
    if (!oGrainTile) {
      oGrainTile = document.createElement('canvas'); oGrainTile.width = oGrainTile.height = 240; const g = oGrainTile.getContext('2d'), d = g.createImageData(240, 240);
      for (let i = 0; i < d.data.length; i += 4) { d.data[i] = 31; d.data[i + 1] = 27; d.data[i + 2] = 24; d.data[i + 3] = Math.random() * 8; }
      g.putImageData(d, 0, 0);
    }
    c.fillStyle = c.createPattern(oGrainTile, 'repeat'); c.fillRect(0, 0, w, h);
  }
  const O_RGB = ['184,93,59', '63,99,77', '217,149,59'];

  // Os 12 meses como nós no fio: quanto mais livros, maior o nó. O melhor mês fica verde.
  function oMonths(c, s, yAt) {
    const max = Math.max(1, ...s.monthBookCounts), best = s.monthBookCounts.indexOf(s.bestMonthCount), rOf = n => n ? 12 + 14 * n / max : 9;
    const x0 = OM + rOf(s.monthBookCounts[0]) + 2, step = (W - OM - rOf(s.monthBookCounts[11]) - 2 - x0) / 11; // +2: metade do contorno
    s.monthBookCounts.forEach((n, i) => {
      const x = x0 + i * step, y = yAt(x), r = rOf(n), col = i === best ? OC.sage : OC.accent;
      c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fillStyle = n ? col : OC.bg; c.fill(); c.strokeStyle = n ? col : OC.edge; c.lineWidth = 4; c.stroke();
      if (n) oText(c, String(n), x, y + 7, oMono(20), OC.bg, 'center');
      oText(c, MONTHS_PT[i][0], x, y + 62, oMono(22), i === best ? OC.sage : OC.muted, 'center');
    });
    return { x: x0 + best * step };
  }
  // Números do ano, só os que existem.
  const oStats = s => [
    [oNum(s.totalBooks), s.totalBooks === 1 ? 'LIVRO LIDO' : 'LIVROS LIDOS', OC.ink],
    s.totalPages && [oNum(s.totalPages), 'PÁGINAS', OC.accent],
    s.avgRating ? [oNum(s.avgRating, 1), 'NOTA MÉDIA', OC.sage] : s.avgPages && s.totalBooks > 1 && [oNum(s.avgPages), 'PÁGINAS POR LIVRO', OC.sage]
  ].filter(Boolean);
  const oAuthor = s => s.facts.author ? s.topAuthors[0] : null; // só quando há um mais lido de verdade
  const oSizes = s => s.longestBook && s.shortestBook && s.longestBook.pages > s.shortestBook.pages; // com 1 livro, ou todos iguais, não há comparação
  const oFanBooks = (s, n) => [...s.topBooks].sort((a, b) => Boolean(b.coverImg) - Boolean(a.coverImg)).slice(0, n);
  function oFan(c, books, cx, cy, w, gap, tilt) {
    const m = (books.length - 1) / 2; if (m) gap = Math.min(gap, (OIN / 2 - oHalf(w, m * tilt)) / m);
    books.forEach((b, i) => oCover(c, b, cx + (i - m) * gap, cy + Math.abs(i - m) ** 2 * w * 0.05, w, (i - m) * tilt, i));
  }

  // A maior saga terminada no ano: todos os volumes lidos, de 1 até o último, e o que faltava lido em `year`. `all` = a estante inteira.
  function oursSagaOf(all, year) {
    const sagas = new Map();
    for (const b of all) {
      const s = b.saga, at = (b.year || 0) * 12 + (b.month || 0); if (b.status !== 'read' || !s || s.total < 2 || !Number.isInteger(s.pos) || s.pos < 1 || s.pos > s.total) continue;
      const v = (sagas.get(s.id) || sagas.set(s.id, { name: s.name, total: 0, vols: new Map() }).get(s.id)); v.total = Math.max(v.total, s.total);
      if (!v.vols.has(s.pos) || at < v.vols.get(s.pos).at) v.vols.set(s.pos, { b, at }); // releitura não conta: vale a primeira vez
    }
    return [...sagas.values()].filter(v => v.vols.size === v.total).map(v => ({ name: (window.rbSagaPt && window.rbSagaPt(v.name)) || OURS_SAGAS[v.name] || v.name, total: v.total, end: Math.max(...[...v.vols.values()].map(x => x.at)), books: [...v.vols].sort((a, b) => a[0] - b[0]).map(x => x[1].b.artCover ? { ...x[1].b, coverImg: x[1].b.artCover.img } : x[1].b) }))
      .filter(v => v.end >= year * 12 && v.end < (year + 1) * 12).sort((a, b) => b.total - a.total || b.end - a.end)[0] || null;
  }
  // O catálogo dá o nome em inglês; estas são as sagas mais lidas com outro nome no Brasil.
  const OURS_SAGAS = {
    'The Hunger Games': 'Jogos Vorazes', 'The Twilight Saga': 'Crepúsculo', 'The Lord of the Rings': 'O Senhor dos Anéis', 'A Song of Ice and Fire': 'As Crônicas de Gelo e Fogo', 'The Chronicles of Narnia': 'As Crônicas de Nárnia',
    'Percy Jackson and the Olympians': 'Percy Jackson e os Olimpianos', 'The Heroes of Olympus': 'Os Heróis do Olimpo', 'The Selection': 'A Seleção', 'Divergent': 'Divergente', 'The Mortal Instruments': 'Os Instrumentos Mortais',
    'The Infernal Devices': 'As Peças Infernais', 'A Court of Thorns and Roses': 'Corte de Espinhos e Rosas', 'Throne of Glass': 'Trono de Vidro', 'Fifty Shades': 'Cinquenta Tons', 'Bridgerton': 'Os Bridgertons', 'Off-Campus': 'Amores Improváveis',
    'Red Queen': 'A Rainha Vermelha', 'The Folk of the Air': 'O Povo do Ar', 'Shatter Me': 'Estilhaça-me', 'The Inheritance Cycle': 'Ciclo A Herança', 'Dune': 'Duna', 'It Ends with Us': 'É Assim que Acaba', 'Foundation': 'Fundação'
  };

  // Maior sequência de dias seguidos e dia com mais páginas em `year` (dias em AAAA-MM-DD). null = a pessoa não registrou leitura no app.
  function oursHabitOf({ days = [], dayPages = {} }, year) {
    const inYear = d => d.startsWith(`${year}-`); let streak = 0, run = 0, prev = NaN;
    for (const d of [...new Set(days)].filter(inYear).sort()) { const t = Date.parse(d) / 864e5; run = t === prev + 1 ? run + 1 : 1; prev = t; streak = Math.max(streak, run); }
    const top = Object.entries(dayPages).filter(([d, n]) => inYear(d) && n > 0).sort((a, b) => b[1] - a[1])[0];
    if (streak < 2) streak = 0; // um dia só não é sequência
    return streak || top ? { streak, best: top ? { pages: top[1], day: Number(top[0].slice(8)), month: Number(top[0].slice(5, 7)) - 1, weekday: new Date(`${top[0]}T12:00`).toLocaleDateString('pt-BR', { weekday: 'long' }) } : null } : null;
  }
  const oPages = n => `${oNum(n)} ${n === 1 ? 'página' : 'páginas'}`;

  // Slides do carrossel, cada um com uma composição. pts = por onde o fio passa; draw = conteúdo (x começa em 0; yAt = altura do fio em x).
  const OURS_SLIDES = [
    { name: 'Capa', pts: () => [[-140, 330], [170, 580], [600, 440]], draw(c, s) {
      oBrand(c, OM, 64);
      const f = oFanBooks(s, 3), pos = [[465, 480, -9], [728, 435, -2], [985, 460, 7]].slice(3 - f.length); // a última capa atravessa para o slide 2
      f.forEach((b, i) => oCover(c, b, pos[i][0], pos[i][1], 280, pos[i][2], i));
      const y = oRich(c, `Meu *${oursYear()}* em livros.`, OM, 752, OIN, 180, { title: true, maxLines: 2 });
      oRich(c, `${s.totalBooks === 1 ? 'Foi' : 'Foram'} *${oBooks(s.totalBooks)}*${s.totalPages ? ` e *${oNum(s.totalPages)} páginas*` : ''} ao longo do ano.`, OM, y + 14, OIN, 38, { maxLines: 1 });
      oSign(c, OM, 1264);
      oText(c, 'ARRASTE', 866, 1274, oMono(22), OC.muted, 'right', 1.6);
      c.strokeStyle = c.fillStyle = OC.accent; c.lineWidth = 2.5; c.beginPath(); c.moveTo(886, 1266); c.lineTo(978, 1266); c.stroke(); c.beginPath(); c.moveTo(976, 1258); c.lineTo(992, 1266); c.lineTo(976, 1274); c.fill();
    } },
    // Os meses andam no fio, lá no alto; o total do ano é o herói.
    { name: 'O ano em números', pts: () => [[90, 455], [430, 330], [790, 425]], draw(c, s, yAt) {
      const best = oMonths(c, s, yAt), n = s.totalBooks, label = `${s.bestMonth}, o melhor mês`;
      c.save(); c.font = oSerif(34, true); const half = c.measureText(label).width / 2; c.restore();
      const bx = Math.min(Math.max(best.x, OM + half), W - OM - half); if (s.facts.month) oText(c, label, bx, Math.min(yAt(bx - half), yAt(bx), yAt(bx + half)) - 56, oSerif(34, true), OC.sage, 'center');
      oLine(c, oNum(n), OM, 940, OIN, 480, 160, z => oSerif(z), OC.accent);
      oText(c, n === 1 ? 'livro lido.' : 'livros lidos.', OM, 1050, oSerif(104, true), OC.ink, 'left', -3);
      const now = new Date(), y0 = oursYear(), end = now.getFullYear() === y0 ? now : new Date(y0, 11, 31), every = Math.max(1, Math.round((end - new Date(y0, 0, 0)) / 864e5 / n));
      const row = [s.totalPages && [oNum(s.totalPages), 'páginas'], n > 1 && [every === 1 ? '1 dia' : `${every} dias`, 'para cada livro'], s.avgRating && [`${oNum(s.avgRating, 1)} ★`, 'nota média']].filter(Boolean), xs = oSpread(row.map(([a, b]) => Math.max(oInk(c, a, oSerif(62)), oInk(c, b, oSans(27)))));
      row.forEach(([a, b], i) => { oText(c, a, xs[i], 1202, oSerif(62), OC.ink); oText(c, b, xs[i], 1246, oSans(27), OC.muted); });
    } },
    // Só para quem registra a leitura no app: cada dia da maior sequência é uma conta no fio; embaixo, a folha do calendário do melhor dia.
    { name: 'Ritmo de leitura', when: s => s.habit, pts: ({ habit: h }) => { const d = h.streak && h.best ? 0 : h.best ? 75 : 220; return [[120, 800 + d], [520, 742 + d], [940, 812 + d]]; }, draw(c, s, yAt) {
      const { streak, best } = s.habit, beads = Math.min(streak, 24), dy = streak && best ? 0 : best ? 80 : 330; // com um dado só, o conteúdo desce para o meio
      oText(c, streak ? 'Minha maior sequência' : 'O dia em que mais li', OM, 196 + dy / 2, oSerif(40, true), OC.sage);
      oLine(c, oNum(streak || best.pages), OM, 560 + dy / 2, OIN, 430, 160, z => oSerif(z), OC.accent);
      oText(c, streak ? 'dias seguidos lendo.' : best.pages === 1 ? 'página num dia só.' : 'páginas num dia só.', OM, 668 + dy / 2, oSerif(84, true), OC.ink, 'left', -2);
      for (let i = 0; i < beads; i++) {
        const r = beads > 14 ? 13 : 17, x = beads > 1 ? OM + r + i * (OIN - 2 * r) / (beads - 1) : OM + r;
        c.beginPath(); c.arc(x, yAt(x), r, 0, Math.PI * 2); c.fillStyle = i === beads - 1 ? OC.sage : OC.accent; c.fill(); c.strokeStyle = OC.bg; c.lineWidth = 5; c.stroke();
      }
      if (!best) return;
      const w = 236, h = 268, cx = OM + (w * Math.cos(0.07) + h * Math.sin(0.07)) / 2, cy = 1082, x = OM + w + 82;
      c.save(); c.translate(cx, cy); c.rotate(-0.07);
      c.save(); oShadow(c, 40, 22, 'rgba(31,27,24,0.28)'); roundRect(c, -w / 2, -h / 2, w, h, 22, '#FFFFFF'); c.restore();
      c.save(); roundRect(c, -w / 2, -h / 2, w, h, 22); c.clip(); c.fillStyle = OC.sage; c.fillRect(-w / 2, -h / 2, w, 70); c.restore();
      oText(c, MONTHS_PT[best.month].toUpperCase(), 0, -h / 2 + 46, oMono(25), OC.bg, 'center', 1); oText(c, String(best.day), 0, h / 2 - 52, oSerif(150), OC.ink, 'center'); c.restore();
      if (streak) oText(c, 'O dia em que mais li', x, 1012, oSerif(40, true), OC.sage);
      const pw = W - OM - x; oLine(c, streak ? oPages(best.pages) : `${best.day} de ${MONTHS_PT[best.month].toLowerCase()}`, x, 1108, pw, 92, 46, z => oSerif(z), OC.ink);
      oText(c, streak ? `${best.weekday}, ${best.day} de ${MONTHS_PT[best.month].toLowerCase()}` : best.weekday, x, 1164, oSans(30), OC.muted);
    } },
    // Página de revista: a favorita grande de um lado, o texto do outro, as outras duas embaixo.
    { name: 'O favorito', pts: s => [[330, 640], [800, s.topBooks.length > 1 ? 885 : 1010]], draw(c, s) {
      const [b, ...more] = s.topBooks.slice(0, 3), dy = more.length ? 0 : 110, x = 596, w = W - OM - x, ty = dy + (b.title.length < 16 ? 70 : 0); // título curto desce para o meio da capa
      oCover(c, b, OM + oHalf(420, 4), 540 + dy, 420, -4, 0);
      oText(c, b.rating ? 'O favorito do ano' : 'Um destaque do ano', x, 330 + ty, oSerif(38, true), OC.accent);
      const y = oRich(c, oPlain(b.title), x, 362 + ty, w, 112, { title: true, maxLines: 4 });
      oLine(c, b.author, x, y + 44, w, 30, 22, z => oSans(z), OC.muted);
      if (b.rating) oText(c, `★ ${oNum(b.rating, 1)}`, x, y + (b.author ? 100 : 50), oSerif(44), OC.sage);
      more.forEach((m, i) => {
        const mx = i ? x : OM, tw = i ? 204 : 230; oCover(c, m, mx + oHalf(160, 3), 1140, 160, i ? 3 : -3, i + 1);
        c.save(); c.font = oSerif(31); const ls = getWrappedLines(c, m.title, tw, 3); c.restore(); ls.forEach((l, k) => oLine(c, l, mx + 192, 1112 + k * 36, tw, 31, 22, z => oSerif(z), OC.ink));
        oLine(c, m.author, mx + 192, 1112 + ls.length * 36 + 2, tw, 23, 18, z => oSans(z), OC.muted);
      });
    } },
    // Só para quem terminou uma saga: os volumes em escada, do primeiro ao último, subindo com o fio.
    { name: 'Saga completa', when: s => s.saga, pts: () => [[180, 900], [880, 690]], draw(c, s) {
      const g = s.saga, vols = g.books.length > 9 ? [...g.books.slice(0, 8), g.books[g.books.length - 1]] : g.books, n = vols.length, pages = g.books.reduce((t, b) => t + (b.pages || 0), 0);
      oText(c, 'Saga completa', OM, 196, oSerif(40, true), OC.sage);
      oRich(c, `Terminei *${g.name.length < 19 ? g.name.replace(/ /g, '\u00a0') : g.name}.*`, OM, 222, OIN, 128, { title: true, maxLines: 2 });
      const w = n < 3 ? 300 : n < 4 ? 270 : 236, x0 = OM + oHalf(w, 5), gap = (W - OM - oHalf(w, 5) - x0) / (n - 1);
      vols.forEach((b, i) => { const k = i / (n - 1) - 0.5; oCover(c, b, x0 + i * gap, 768 - k * (n < 4 ? 60 : 150), w, k * 10, i); });
      const nw = oLine(c, oNum(g.total), OM, 1250, 300, 250, 120, z => oSerif(z), OC.accent);
      oText(c, 'livros, do primeiro ao último', OM + nw + 22, pages ? 1180 : 1246, oSerif(44, true), OC.ink);
      if (pages) oText(c, `${oNum(pages)} páginas de uma história só`, OM + nw + 22, 1240, oSans(30), OC.muted);
    } },
    // Um círculo por gênero, do tamanho do que foi lido. O fio passa por trás deles.
    { name: 'Gêneros', when: s => s.topGenres.length, pts: () => [[210, 800], [620, 720], [1010, 830]], draw(c, s) {
      const g = s.topGenres.slice(0, 4), a = oAuthor(s), cols = [OC.accent, OC.sage, OC.amber, OC.ink];
      oRich(c, `O ano teve *${g[1] && g[0].count > g[1].count ? 'mais ' : ''}${oPlain(g[0].name)}.*`, OM, 160, OIN, 112, { title: true, maxLines: 2 });
      // Área proporcional aos livros (com um mínimo para o nome caber), em zigue-zague e sem um encostar no outro.
      const rel = g.map(x => Math.max(0.46, Math.sqrt(x.count / g[0].count))); let R = g.length > 1 ? 290 : 235, r, xs, dy, total;
      for (;; R -= 1) {
        r = rel.map(v => v * R); xs = [r[0]]; dy = [0];
        for (let i = 1; i < r.length; i++) { const d = r[i - 1] + r[i] + 14, v = d * 0.75; xs.push(xs[i - 1] + Math.sqrt(d * d - v * v)); dy.push(i % 2 ? dy[i - 1] - v : dy[i - 1] + v); }
        total = Math.max(...xs.map((x, i) => x + r[i])); if ((total <= OIN && Math.max(...dy.map((v, i) => v + r[i])) - Math.min(...dy.map((v, i) => v - r[i])) <= 620) || R < 90) break;
      }
      if (g.length > 1 && total < OIN) { xs = xs.map((x, i) => x + (OIN - total) * i / (g.length - 1)); total = OIN; } // abre até as réguas
      const top = Math.min(...dy.map((v, i) => v - r[i])), bottom = Math.max(...dy.map((v, i) => v + r[i])), x0 = (W - total) / 2, y0 = 775 - (top + bottom) / 2;
      g.forEach((x, i) => {
        const cx = x0 + xs[i], cy = y0 + dy[i], sz = Math.max(24, Math.min(50, r[i] * 0.24)), ink = cols[i] === OC.amber ? OC.ink : OC.bg;
        c.save(); oShadow(c, 40, 20, 'rgba(31,27,24,0.28)'); c.fillStyle = cols[i]; c.beginPath(); c.arc(cx, cy, r[i], 0, Math.PI * 2); c.fill(); c.restore();
        c.save(); c.font = oSerif(sz); const ls = getWrappedLines(c, x.name, r[i] * 1.5, 3); c.restore(); const ty = cy - (ls.length - 1) * sz * 0.54 - sz * 0.15;
        ls.forEach((l, k) => oLine(c, l, cx, ty + k * sz * 1.08, r[i] * 1.6, sz, 18, z => oSerif(z), ink, 'center'));
        oText(c, oBooks(x.count), cx, ty + (ls.length - 1) * sz * 1.08 + sz * 0.95, oSans(Math.max(20, sz * 0.58), 600), ink, 'center');
      });
      if (a) { oText(c, 'Quem eu mais li', OM, 1180, oSans(28), OC.muted); oLine(c, a.name, OM, 1246, 660, 64, 32, z => oSerif(z), OC.ink); oText(c, oBooks(a.count), W - OM, 1246, oSerif(48, true), OC.accent, 'right'); }
    } },
    // As capas em cima, com o fio subindo da curta para a longa; o título fecha embaixo.
    { name: 'Do menor ao maior', when: oSizes, pts: () => [[250, 660], [740, 470]], draw(c, s) {
      const a = s.shortestBook, b = s.longestBook;
      const xb = W - OM - 2 * oHalf(392, 3); // a capa longa encosta na régua direita e o texto dela começa junto com a capa
      oCover(c, a, OM + oHalf(216, 4), 672, 216, -4, 1); oCover(c, b, xb + oHalf(392, 3), 510, 392, 3, 0);
      [[a, OM, 350], [b, xb, W - OM - xb]].forEach(([k, x, w]) => { oLine(c, `${oNum(k.pages)} páginas`, x, 925, w, 56, 34, z => oSerif(z), OC.accent); oLine(c, k.title, x, 972, w, 30, 22, z => oSans(z, 600), OC.ink); });
      oRich(c, 'Do mais *curto* ao mais *longo.*', OM, 1046, 720, 112, { title: true, maxLines: 2 });
    } },
    // A pessoa no centro, com os livros do ano atrás.
    { name: 'Perfil', pts: () => [[190, 600], [880, 640], [1240, 520]], draw(c, s) {
      const me = state.signOn && state.readerName, now = (state.booksAll || []).find(b => b.status === 'currently-reading'), f = oFanBooks(s, me ? 4 : 5), x = W / 2;
      oRich(c, me ? `Bora ler juntos em *${oursYear() + 1}?*` : 'E a estante *continua.*', x, 160, me ? 660 : 820, 108, { title: true, maxLines: 2, align: 'center' });
      if (me) {
        const m = (f.length - 1) / 2, gap = m ? Math.min(236, (OIN / 2 - oHalf(224, m * 7)) / m) : 0;
        f.forEach((b, i) => { const k = i - m; oCover(c, b, x + k * gap, 610 + k * k * 16, 224, k * 7, i); });
        c.save(); oShadow(c, 44, 22, 'rgba(31,27,24,0.4)'); c.fillStyle = OC.bg; c.beginPath(); c.arc(x, 690, 152, 0, Math.PI * 2); c.fill(); c.restore();
        drawSignAvatar(c, x - 140, 690, 280);
      } else oFan(c, f, x, 620, 236, 152, 7);
      oLine(c, state.readerName || 'Minha estante', x, 950, OIN, 76, 36, z => oSerif(z), OC.ink, 'center');
      oLine(c, `${oBooks(s.totalBooks)} em ${oursYear()}${now ? `, e agora lendo ${now.title}` : ''}`, x, 1004, OIN, 30, 22, z => oSans(z), OC.muted, 'center');
      if (me) oPill(c, 'Me segue no RetroBook', x, 1052, 32, OC.accent, '#FFFFFF', 'center');
      oText(c, 'Faça a sua no RetroBook', x, 1266, oSans(23), OC.muted, 'center');
    } }
  ];
  const oursSlides = s => OURS_SLIDES.filter(x => !x.when || (s && x.when(s)));
  const oursTemplates = () => (state.oursFormat === 'carousel' ? oursSlides(state.stats) : [0]).map((x, i) => ({
    id: `${oursYear()}-${state.oursFormat}${x ? `-${i + 1}` : ''}`, name: x ? `${i + 1}. ${x.name}` : OURS_LABEL[state.oursFormat], title: 'Nossa Retrospectiva', sub: `Retrospectiva de ${oursYear()}` }));

  function drawOursSlide(c, index, s) {
    const list = oursSlides(s), n = list.length;
    c.beginPath(); c.rect(0, 0, W, 1350); c.clip(); c.translate(-index * W, 0);
    oPaper(c, W * n, 1350, list.map((_, i) => [i * W + 250, i % 2 ? 980 : 330, O_RGB[i % 3]]));
    const yAt = oCurve(list.flatMap((x, i) => x.pts(s).map(([px, py]) => [px + i * W, py]))); oThread(c, yAt, W * n);
    // Desenha também os vizinhos: é o que faz uma capa continuar no slide seguinte.
    for (let i = Math.max(0, index - 1); i <= Math.min(n - 1, index + 1); i++) {
      c.save(); c.translate(i * W, 0); list[i].draw(c, s, x => yAt(x + i * W));
      for (let k = 0; k < n; k++) roundRect(c, W - OM - (n - k) * 34 + 8, 82, 26, 6, 3, k === i ? OC.accent : OC.edge);
      c.restore();
    }
  }
  // Story e feed: uma página só e nada em caixa. A favorita no centro das capas, os números grandes, os meses na onda e os fatos soltos no papel.
  function drawOursPoster(c, s) {
    const feed = state.oursFormat === 'feed', h = oursH(), a = oAuthor(s), fav = s.topBooks[0], top = feed ? 60 : 110;
    oPaper(c, W, h, [[900, h * 0.12, O_RGB[0]], [120, h * 0.48, O_RGB[2]], [960, h * 0.86, O_RGB[1]]]);
    // com sequência e melhor dia, tudo sobe um pouco para a linha deles caber embaixo
    const hb = s.habit, y = feed ? (hb ? { fan: 335, num: 660, wave: 792, facts: 922, habit: 1236 } : { fan: 345, num: 690, wave: 845, facts: 1000 })
      : hb ? { fan: 806, num: 1200, wave: 1350, facts: 1484, habit: 1802 } : { fan: 845, num: 1290, wave: 1444, facts: 1594 };
    const wave = oCurve([[-120, y.wave + 34], [330, y.wave - 26], [780, y.wave + 22], [1200, y.wave - 34]]);
    oThread(c, oCurve(feed ? [[-200, 520], [180, 484], [840, 400], [1240, 520]] : [[-160, y.fan - 85], [300, y.fan + 55], [800, y.fan - 25], [1240, y.fan + 95]]), W); oThread(c, wave, W);
    oBrand(c, OM, top); oSign(c, W - OM, top + 21, 'right');
    oRich(c, `Meu *${oursYear()}* em livros.`, OM, feed ? 158 : 226, feed ? 500 : OIN, feed ? 122 : 176, { title: true, maxLines: 2 });
    // de fora para dentro: a favorita fica por cima, maior
    const f = [fav, ...oFanBooks(s, 6).filter(b => b !== fav)].slice(0, feed ? 3 : 5), big = feed ? (hb ? 178 : 190) : hb ? 268 : 300, n2 = [1, 0.84, 0.7], tilt = feed ? 9 : 7;
    const gaps = feed ? [0, 92] : [0, 192, OIN / 2 - oHalf(big * n2[2], 2 * tilt)];
    if (!feed && f.length > 3) gaps[1] = gaps[2] * 0.565;
    // quanto o leque avança para cada lado: no feed ele encosta na régua direita, no story fica no centro
    const ext = n => gaps[n] + oHalf(big * n2[n], n * tilt), toL = ext(Math.floor(f.length / 2)), toR = ext(Math.floor((f.length - 1) / 2)), cx = feed ? W - OM - toR : W / 2 + (toL - toR) / 2;
    f.map((b, i) => [b, i, i % 2 ? -Math.ceil(i / 2) : Math.ceil(i / 2)]).reverse().forEach(([b, i, k]) => {
      const n = Math.abs(k); oCover(c, b, cx + Math.sign(k) * gaps[n], y.fan + n * n * 14, big * n2[n], k * tilt, i);
    });
    // números: o de livros é o herói
    const [first, ...more] = oStats(s), size = feed ? (hb ? 170 : 190) : 230;
    const hero = Math.max(Math.min(350, oInk(c, first[0], oSerif(size))), oInk(c, first[1].toLowerCase(), oSerif(40, true)));
    const xs = oSpread([hero, ...more.map(([n, l]) => Math.max(oInk(c, n, oSerif(92)), oInk(c, l.toLowerCase(), oSans(28))))]);
    oLine(c, first[0], OM, y.num, 350, size, 90, z => oSerif(z), OC.accent);
    more.forEach(([n, label], i) => { const x = xs[i + 1]; oText(c, n, x, y.num - 46, oSerif(92), OC.ink); oText(c, label.toLowerCase(), x, y.num, oSans(28), OC.muted); });
    c.save(); c.font = oSerif(size); const nw = Math.min(350, c.measureText(first[0]).width); c.restore();
    oText(c, first[1].toLowerCase(), more.length ? OM : OM + nw + 24, more.length ? y.num + 50 : y.num, oSerif(40, true), OC.accent);
    oMonths(c, s, wave);
    const g = s.saga, sizes = oSizes(s), cw = sizes ? 470 : (OIN - 48) / 2, facts = [ // quem terminou uma saga vê a saga no lugar do autor
      [fav.rating ? 'Favorito' : 'Destaque', fav.title, OC.accent], s.facts.genre ? ['Gênero do ano', s.facts.genre.value, OC.sage] : s.facts.genres && [s.facts.genres.label, s.facts.genres.value, OC.sage], g ? [`Saga completa, ${oBooks(g.total)}`, g.name, OC.accent, g.books] : a ? ['Quem eu mais li', a.name, OC.sage] : s.facts.authors && [s.facts.authors.label, s.facts.authors.value, OC.sage], !sizes && s.facts.month && ['Melhor mês', s.facts.month.value, OC.accent]
    ].filter(Boolean);
    facts.forEach(([label, main, col, vols], i) => {
      const x = sizes ? OM : OM + (i % 2) * (cw + 48), fy = y.facts + (sizes ? i * 100 : Math.floor(i / 2) * 150), w = !sizes && facts.length % 2 && i === facts.length - 1 ? OIN : cw;
      const lw = oText(c, label, x, fy, oSans(25, 600), col);
      if (sizes) { // três fatos empilhados: uma linha cada, e as capas da saga em miniatura depois do nome
        const tw = oLine(c, main, x, fy + 46, vols ? w - 152 : w, 44, vols ? 22 : 26, z => oSerif(z), OC.ink);
        (vols || []).slice(0, 5).forEach((b, k) => oCover(c, b, x + Math.max(lw, tw) + 50 + k * 21, fy + 22, 48, -4 + k * 2, k));
        return;
      }
      c.save(); c.font = oSerif(36); const long = c.measureText(main).width > w; c.font = oSerif(34); const lines = long ? getWrappedLines(c, main, w, 2) : [main]; c.restore();
      lines.forEach((l, k) => oLine(c, l, x, fy + (long ? 44 + k * 38 : 54), w, long ? 34 : 50, 26, z => oSerif(z), OC.ink));
    });
    if (hb) {
      const { streak, best } = hb, row = [streak && ['Maior sequência', `${streak} dias seguidos`, OC.accent], best && ['Dia em que mais li', `${oPages(best.pages)}, ${best.day} de ${MONTHS_PT[best.month].slice(0, 3).toLowerCase()}`, OC.sage]].filter(Boolean);
      row.forEach(([label, main, col], i) => { const x = i ? (sizes ? 592 : OM + cw + 48) : OM; oText(c, label, x, y.habit, oSans(25, 600), col); oLine(c, main, x, y.habit + 46, i ? W - OM - x : row.length > 1 ? 470 : OIN, 44, 26, z => oSerif(z), OC.ink); });
    }
    if (!sizes) return;
    // Do menor ao maior: as duas capas em pé no mesmo chão, com o fio subindo de uma para a outra.
    const floor = y.facts + 218, col = 592, x1 = col + oHalf(92, 3), x2 = W - OM - oHalf(144, 3); // `col`: régua da segunda coluna
    oText(c, 'Do menor ao maior', col, y.facts, oSans(25, 600), OC.accent);
    c.save(); c.translate(x1 + 20, 0); oThread(c, oCurve([[-20, floor - 50], [(x2 - x1) * 0.28, floor - 62], [(x2 - x1) * 0.56, floor - 112], [x2 - x1 - 20, floor - 130]]), x2 - x1 - 40); c.restore();
    oCover(c, s.shortestBook, x1, floor - 69, 92, -3, 1); oCover(c, s.longestBook, x2, floor - 108, 144, 3, 0);
    [[s.shortestBook, col, 'left'], [s.longestBook, W - OM, 'right']].forEach(([b, x, al]) => oText(c, `${oNum(b.pages)} páginas`, x, floor + 46, oSans(25, 600), OC.ink, al));
  }
  function drawOurs(c, index, s) {
    ensureOursFonts();
    if (!s || !s.totalBooks) { drawEmptyStory(c); return; }
    if (state.oursFormat === 'carousel') drawOursSlide(c, index, s); else drawOursPoster(c, s);
  }

  // ---------- Diário do Mês e Meu Ano: uma pergunta por arte ("como foi meu mês?" e "que ano eu tive?"), no visual da Nossa Retrospectiva ----------
  const isoDay = (y, m, d) => `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  // Dias do mês com leitura: os registrados no app; sem registro no mês, os dias entre o começo e o fim de cada livro. `ends`: dia -> livros terminados nele.
  function monthLog(books, days, year, month) {
    const size = new Date(year, month + 1, 0).getDate(), ends = {}, own = days.filter(d => d.startsWith(isoDay(year, month, 1).slice(0, 8))).map(d => Number(d.slice(8)));
    const on = new Set(own), stamp = p => p.year * 372 + p.month * 31 + p.day;
    for (const b of books) {
      const e = parseDateFlexible(b.dateFormatted), a = parseDateFlexible(b.startDateFormatted);
      if (e?.day && e.year === year && e.month === month) (ends[e.day] ||= []).push(b);
      if (!own.length && a && e) for (let d = 1; d <= size; d++) { const t = stamp({ year, month, day: d }); if (t >= stamp(a) && t <= stamp(e)) on.add(d); }
    }
    return { size, first: new Date(year, month, 1).getDay(), on, ends, logged: own.length > 0 };
  }
  // Páginas deste mês contra o anterior. Mês em aberto só compara quando já passou o outro.
  function versusLastMonth(all, year, month, now = new Date()) {
    const sum = (y, m) => all.filter(b => b.status === 'read' && b.year === y && b.month === m).reduce((a, b) => a + b.pages, 0);
    const [py, pm] = month ? [year, month - 1] : [year - 1, 11], before = sum(py, pm), diff = sum(year, month) - before;
    const open = now.getFullYear() === year && now.getMonth() === month;
    return before && diff && !(open && diff < 0) ? { diff, month: pm } : null;
  }
  // Os livros que contam o ano, sem repetir livro: quem é o maior e o mais demorado aparece uma vez, com os dois títulos.
  function yearRoles(s, open) {
    const timed = s.readBooks.map(b => ({ b, days: getSingleReadingMetrics(b).days })).filter(x => x.b.pages && x.days > 0), many = timed.length > 1;
    const fast = many ? [...timed].sort((x, z) => z.b.pages / z.days - x.b.pages / x.days)[0] : null, slow = many ? [...timed].sort((x, z) => z.days - x.days)[0] : null;
    const dated = s.readBooks.map(b => ({ b, d: parseDateFlexible(b.dateFormatted) })).filter(x => x.d?.day).sort((x, z) => (x.d.year - z.d.year) || (x.d.month - z.d.month) || (x.d.day - z.d.day));
    const [r1, r2] = s.topBooks, chosen = [...s.readBooks].filter(b => b.top).sort((a, b) => a.top - b.top)[0], fav = chosen || (r1?.rating && r1.rating > (r2 ? r2.rating : 0) ? r1 : null);
    const sizes = s.longestBook && s.shortestBook && s.longestBook.pages > s.shortestBook.pages, days = n => `${oNum(n)} ${n === 1 ? 'dia' : 'dias'}`;
    const on = x => `terminado em ${x.d.day} de ${MONTHS_PT[x.d.month].toLowerCase()}`, period = s.selectedYear === 'all' ? '' : ' do ano';
    const list = [
      fav && ['O livro do ano', fav, fav.rating ? `★ ${oNum(fav.rating, 1)}` : ''],
      sizes && (slow?.b === s.longestBook ? ['O maior e mais demorado', slow.b, `${oPages(slow.b.pages)} em ${days(slow.days)}`] : ['O maior', s.longestBook, oPages(s.longestBook.pages)]),
      fast && [sizes && fast.b === s.shortestBook ? 'O menor e mais rápido' : 'O mais rápido', fast.b, `${oPages(fast.b.pages)} em ${days(fast.days)}`],
      slow && slow.days > fast.days && ['O mais demorado', slow.b, `${oPages(slow.b.pages)} em ${days(slow.days)}`],
      sizes && ['O menor', s.shortestBook, oPages(s.shortestBook.pages)],
      dated.length > 1 && [`O primeiro${period}`, dated[0].b, on(dated[0])],
      dated.length > 1 && [open ? 'O mais recente' : `O último${period}`, dated[dated.length - 1].b, on(dated[dated.length - 1])]
    ].filter(Boolean), used = new Set();
    return list.filter(([, b]) => !used.has(b) && used.add(b)).slice(0, 4);
  }
  // Livro com a ficha ao lado: rótulo, título e dados. (x, y) é o canto da capa.
  function oFicha(c, b, x, y, w, cw, { label, lines, size = 34, color = OC.accent, i = 0 }) {
    const tx = x + cw + 26, tw = w - cw - 26, h = cw * 1.5; oCover(c, b, x + cw / 2, y + h / 2, cw, 0, i);
    c.save(); c.font = oSerif(size); while (size > 18 && b.title.split(' ').some(t => c.measureText(t).width > tw)) c.font = oSerif(size -= 1); // a palavra mais longa cabe na coluna
    const wrap = () => getWrappedLines(c, b.title, tw, tw < 200 ? 3 : 2); let ls = wrap();
    while (size > 22 && /(…|\.\.\.)$/.test(ls[ls.length - 1]) && !/(…|\.\.\.)$/.test(b.title)) { c.font = oSerif(size -= 1); ls = wrap(); } c.restore();
    const lh = size * 1.12, bh = (label ? 38 : 0) + ls.length * lh + lines.length * 34; let ty = y + (h - bh) / 2 + (label ? 22 : size * 0.8);
    if (label) { oLine(c, label, tx, ty, tw, 25, 19, z => oSans(z, 600), color); ty += 16 + size * 0.8; }
    ls.forEach(l => { oText(c, l, tx, ty, oSerif(size), OC.ink); ty += lh; });
    lines.forEach((l, k) => oLine(c, l, tx, ty + k * 34, tw, 25, 17, z => oSans(z), OC.muted));
  }
  const oFact = (c, [label, main, sub, col], x, y, w) => { oText(c, label, x, y, oSans(25, 600), col); oLine(c, main, x, y + 48, w, 44, 26, z => oSerif(z), OC.ink); if (sub) oLine(c, sub, x, y + 84, w, 25, 19, z => oSans(z), OC.muted); };

  function drawDiarioMes(c, s, showStats, showStars) {
    if (s.selectedYear === 'all') { drawMeuAno(c, s, showStats, showStars); return; } // sem mês não há calendário
    ensureOursFonts();
    const year = Number(s.selectedYear), month = Number(s.selectedMonth), name = MONTHS_PT[month].toLowerCase(), n = s.totalBooks;
    const log = monthLog(s.readBooks, s.log?.days || [], year, month), rows = Math.ceil((log.first + log.size) / 7);
    oPaper(c, W, H, [[900, 230, O_RGB[0]], [120, 980, O_RGB[2]], [960, 1650, O_RGB[1]]]);
    oBrand(c, OM, 110); oSign(c, W - OM, 131, 'right');
    const ty = oRich(c, `Meu *${name}* em\u00a0livros.`, OM, 206, OIN, 150, { title: true, maxLines: 2 }), vs = showStats && s.versus;
    oRich(c, `*${oBooks(n)}*${showStats && s.totalPages ? ` e *${oPages(s.totalPages)}*` : ''}.${vs ? ` ${Math.abs(vs.diff) === 1 ? 'É' : 'São'} *${oNum(Math.abs(vs.diff))} a ${vs.diff > 0 ? 'mais' : 'menos'}* que em ${MONTHS_PT[vs.month].toLowerCase()}.` : ''}`, OM, ty + 14, OIN, 36, { maxLines: 1 });

    // Calendário: os dias seguidos de leitura viram uma faixa só; a capa fica no dia em que o livro terminou.
    const top = 690, rowH = Math.min(136, 650 / rows), ch = rowH - 14, cw = ch / 1.5, r = cw / 2, xOf = k => OM + r + k * (OIN - r * 2) / 6, yOf = k => top + rowH * (k + 0.5);
    ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].forEach((d, k) => oText(c, d, xOf(k), top - 14, oMono(22), OC.muted, 'center'));
    for (let row = 0; row < rows; row++) for (let k = 0; k < 7; k++) {
      const at = q => { const d = row * 7 + q - log.first + 1; return q >= 0 && q < 7 && d >= 1 && d <= log.size && log.on.has(d); };
      if (!at(k) || at(k - 1)) continue;
      let e = k; while (at(e + 1)) e++;
      roundRect(c, xOf(k) - r, yOf(row) - r, xOf(e) - xOf(k) + r * 2, r * 2, r, 'rgba(184,93,59,0.2)');
    }
    for (let d = 1; d <= log.size; d++) {
      const p = log.first + d - 1, x = xOf(p % 7), y = yOf(Math.floor(p / 7)), done = log.ends[d];
      if (!done) { oText(c, String(d), x, y + 10, oSans(28, log.on.has(d) ? 700 : 500), log.on.has(d) ? OC.accent : OC.muted, 'center'); continue; }
      done.slice(0, 2).reverse().forEach((b, i, l) => oCover(c, b, x + (l.length > 1 ? (i ? 7 : -7) : 0), y, cw, l.length > 1 ? (i ? 4 : -5) : 0, i));
      if (done.length > 2) oPill(c, `+${done.length - 2}`, x, y + ch / 2 - 26, 17, OC.ink, OC.bg, 'center');
    }
    const ly = top + rowH * rows + 38;
    if (log.on.size) { roundRect(c, OM, ly - 19, 46, 24, 12, 'rgba(184,93,59,0.3)'); oText(c, log.logged ? 'dias em que eu li' : 'dias com um livro em andamento', OM + 60, ly, oSans(24), OC.muted); }
    if (Object.keys(log.ends).length) oText(c, 'capa: dia em que terminei', W - OM, ly, oSans(24), OC.muted, 'right');

    // Fichas de até três livros: com mais que isso, os mais bem avaliados.
    const few = s.topBooks.slice(0, 3), gap = 34, fw = (OIN - gap * (few.length - 1)) / few.length, fy = 1494, big = few.length < 3;
    if (n > 3 && s.avgRating) oText(c, 'Os que mais gostei', OM, fy - 24, oSans(25, 600), OC.accent);
    few.forEach((b, i) => {
      const days = getSingleReadingMetrics(b).days, stars = showStars && b.rating ? `★ ${oNum(b.rating, 1)}` : '', time = showStats && days ? `${days} ${days === 1 ? 'dia' : 'dias'}` : '';
      oFicha(c, b, OM + i * (fw + gap), fy, fw, big ? 124 : 108, { lines: [stars, time || (showStats && b.pages ? oPages(b.pages) : '')].filter(Boolean), size: few.length === 1 ? 50 : big ? 36 : 28, i });
    });

    const timed = s.readBooks.map(b => ({ b, days: getSingleReadingMetrics(b).days })).filter(x => x.b.pages && x.days > 0).sort((x, z) => z.b.pages / z.days - x.b.pages / x.days), fast = timed.length > 1 && timed[0];
    const best = Object.entries(s.log?.dayPages || {}).filter(([d, p]) => d.startsWith(isoDay(year, month, 1).slice(0, 8)) && p > 0).sort((a, b) => b[1] - a[1])[0], now = s.stillReading, g = s.facts.genre, a = s.facts.author, rate = showStars && s.facts.rating;
    const facts = [
      showStats && best && ['O dia em que mais li', oPages(best[1]), `${Number(best[0].slice(8))} de ${name}`, OC.accent],
      showStats && fast && ['O mais rápido', fast.b.title, `${oPages(fast.b.pages)} em ${fast.days} ${fast.days === 1 ? 'dia' : 'dias'}`, OC.accent],
      now && ['Ainda lendo', now.title, now.pages && now.currentPage ? `página ${oNum(now.currentPage)} de ${oNum(now.pages)}` : now.author, OC.sage],
      a && ['Quem eu mais li', a.value, oBooks(s.topAuthors[0].count), OC.sage], g && ['Gênero do mês', g.value, oBooks(s.topGenres[0].count), OC.sage],
      rate && n > 1 && ['Minha nota média', rate.value, '', OC.sage]
    ].filter(Boolean), pair = now && facts.length > 2 ? [facts[0], facts.find(f => f[0] === 'Ainda lendo')] : facts.slice(0, 2);
    pair.forEach((f, i) => oFact(c, f, OM + i * (OIN / 2 + 17), 1754, pair.length > 1 ? OIN / 2 - 17 : OIN));
  }

  function drawMeuAno(c, s, showStats, showStars) {
    ensureOursFonts();
    const all = s.selectedYear === 'all', year = Number(s.selectedYear), today = new Date(), open = !all && today.getFullYear() === year, n = s.totalBooks;
    oPaper(c, W, H, [[900, 230, O_RGB[0]], [120, 920, O_RGB[2]], [960, 1650, O_RGB[1]]]);
    oBrand(c, OM, 110); oSign(c, W - OM, 131, 'right');
    const ty = oRich(c, all ? 'Minhas *leituras*, livro\u00a0a\u00a0livro.' : `Meu *${year}*, livro\u00a0a\u00a0livro.`, OM, 206, OIN, 150, { title: true, maxLines: 2 });
    const every = all || n < 2 ? 0 : Math.max(1, Math.round(((open ? today : new Date(year, 11, 31)) - new Date(year, 0, 0)) / 864e5 / n));
    oRich(c, `*${oBooks(n)}*${showStats && s.totalPages ? ` e *${oPages(s.totalPages)}*` : ''}${showStats && every ? `, um livro a cada *${every === 1 ? 'dia' : `${every} dias`}*` : ''}.`, OM, ty + 14, OIN, 36, { maxLines: 1 });

    // Estante do ano: cada livro no mês em que terminou, do chão para cima. "Todos os anos" troca os meses por anos; sem datas, as pilhas são só dos livros.
    const years = [...new Set(s.readBooks.map(b => b.year).filter(Boolean))].sort((a, b) => a - b).slice(-12);
    const cols = !all ? MONTHS_PT.map((m, i) => ({ tag: m[0], books: s.readBooks.filter(b => b.month === i) }))
      : years.length ? years.map(y => ({ tag: String(y), books: s.readBooks.filter(b => b.year === y) })) : Array.from({ length: Math.min(12, n) }, (_, i) => ({ tag: '', books: s.readBooks.filter((_, k) => k % 12 === i) }));
    const most = Math.max(...cols.map(x => x.books.length)), best = cols.filter(x => x.books.length === most).length === 1 && most > 1 ? cols.findIndex(x => x.books.length === most) : -1;
    const cw = 66, ch = 99, roof = 624, room = 372, step = most > 1 ? Math.min(ch + 5, (room - ch) / (most - 1)) : 0, floor = roof + room - (room - ch - step * (most - 1)) / 2;
    const xOf = i => cols.length > 1 ? OM + cw / 2 + i * (OIN - cw) / (cols.length - 1) : W / 2;
    oThread(c, () => floor + 18, W);
    cols.forEach((col, i) => {
      const x = xOf(i), list = [...col.books].sort((a, b) => (parseDateFlexible(a.dateFormatted)?.day || 0) - (parseDateFlexible(b.dateFormatted)?.day || 0));
      for (let k = list.length - 1; k >= 0; k--) oCover(c, list[k], x, floor - ch / 2 - k * step, cw, 0, i + k); // de cima para baixo: o topo de cada capa fica à vista
      if (!list.length) { c.beginPath(); c.arc(x, floor + 18, 9, 0, Math.PI * 2); c.fillStyle = OC.bg; c.fill(); c.strokeStyle = OC.edge; c.lineWidth = 4; c.stroke(); }
      if (col.tag) oText(c, col.tag, x, floor + 64, oMono(22), i === best ? OC.sage : OC.muted, 'center');
    });

    const y1 = 1116, gap = 34, half = (OIN - gap) / 2;
    const roles = yearRoles(s, open), solo = n === 1 && s.readBooks[0]; // um livro só: a ficha dele ocupa o lugar dos quatro e das barras
    if (solo) {
      const d = getSingleReadingMetrics(solo).days, time = showStats && [solo.pages && oPages(solo.pages), d && `${oNum(d)} ${d === 1 ? 'dia' : 'dias'} de leitura`].filter(Boolean).join(' em ');
      oFicha(c, solo, OM, y1 + 20, OIN, 300, { label: 'O livro do ano', lines: [solo.author, time, showStars && solo.rating && `★ ${oNum(solo.rating, 1)}`].filter(Boolean), size: 56 });
    } else roles.forEach(([label, b, value], i) => oFicha(c, b, OM + (i % 2) * (half + gap), y1 + Math.floor(i / 2) * 186, half, 108, { label, lines: (label === 'O livro do ano' ? showStars : showStats) && value ? [value] : [], size: 32, color: i % 2 ? OC.sage : OC.accent, i }));

    // Gosto: cada barra diz quantos livros são.
    const rates = [...new Set(s.readBooks.map(b => b.rating).filter(Boolean))].sort((a, b) => b - a), whole = rates.length > 4;
    const byRate = (whole ? [...new Set(rates.map(Math.floor))] : rates).slice(0, 5).map(v => [whole && rates.includes(v + 0.5) ? `${v} a ${oNum(v + 0.5, 1)} ★` : `${oNum(v, 1)} ★`, s.readBooks.filter(b => b.rating && (whole ? Math.floor(b.rating) : b.rating) === v).length]);
    const rest = s.topGenres.slice(4), genres = [...s.topGenres.slice(0, 4).map(g => [g.name, g.count]), ...(rest.length > 1 ? [['Outros', rest.reduce((t, g) => t + g.count, 0)]] : rest.map(g => [g.name, g.count]))];
    const bars = [s.topGenres.length && ['O que eu li', genres, OC.accent, 196], showStars && byRate.length && ['As notas que eu dei', byRate, OC.sage, whole ? 130 : 70]].filter(b => b && !solo), by = 1534;
    bars.forEach(([label, list, col, lw], i) => {
      const w = bars.length > 1 ? half : OIN, x = OM + i * (half + gap), max = Math.max(...list.map(l => l[1])), x0 = x + lw, bw = w - lw - 46;
      oText(c, label, x, by, oSans(25, 600), col);
      list.forEach(([t, q], k) => { const y = by + 44 + k * 37, len = Math.max(18, bw * q / max); oLine(c, t, x, y, lw - 14, 25, 18, z => oSans(z, 600), OC.ink); roundRect(c, x0, y - 17, len, 18, 9, col); oText(c, oNum(q), x0 + len + 12, y, oSans(25, 600), OC.muted); });
    });

    const { streak, best: day } = s.habit || {}, month = !all && !solo && s.facts.month, g = solo && s.topGenres[0], a = s.facts.author;
    const facts = [
      showStats && streak && ['Minha maior sequência', `${streak} dias seguidos`, '', OC.accent],
      showStats && day && ['O dia em que mais li', `${oPages(day.pages)}, ${day.day} de ${MONTHS_PT[day.month].slice(0, 3).toLowerCase()}`, '', OC.sage],
      a && ['Quem eu mais li', `${a.value}, ${oBooks(s.topAuthors[0].count)}`, '', OC.accent], month && ['Meu melhor mês', month.value, '', OC.sage],
      g && ['Gênero', g.name, '', OC.sage]
    ].filter(Boolean).slice(0, 2);
    facts.forEach((f, i) => oFact(c, f, OM + i * (half + gap), 1788, facts.length > 1 ? half : OIN));
  }

  // ---------- Nossa Leitura: um livro só (concluído ou em andamento), no visual da Nossa Retrospectiva ----------
  // As contas no fio são o progresso: cheias até a página atual; com o livro terminado, todas cheias.
  function oBeads(c, yAt, x0, x1, n, r, pct) {
    const done = pct >= 100 ? n : Math.min(n - 1, Math.max(pct > 0 ? 1 : 0, Math.round(n * pct / 100)));
    for (let i = 0; i < n; i++) {
      const last = i === done - 1, R = last ? r * 1.35 : r, x = x0 + r * 1.35 + i * (x1 - x0 - r * 2.7) / (n - 1), on = i < done;
      c.beginPath(); c.arc(x, yAt(x), R, 0, Math.PI * 2); c.fillStyle = on ? (last ? OC.sage : OC.accent) : OC.bg; c.fill();
      c.strokeStyle = on ? OC.bg : OC.edge; c.lineWidth = on ? 5 : 4; c.stroke();
    }
  }
  // O que as duas versões mostram. nums: [número, o que é], do mais importante para o menos.
  function oBookFacts(s, showStats, showStars) {
    const b = s.singleBook, rm = getSingleReadingMetrics(b), read = !rm.isReading, left = rm.totalPages - rm.currentPage;
    const day = t => { const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(t); return m && MONTHS_SHORT[m[2] - 1] ? `${Number(m[1])} de ${MONTHS_SHORT[m[2] - 1].toLowerCase()}` : ''; };
    const days = rm.days > 0 && [oNum(rm.days), rm.days === 1 ? 'dia de leitura' : 'dias de leitura'];
    const nums = !showStats ? [] : (read
      ? [rm.totalPages && [oNum(rm.totalPages), rm.totalPages === 1 ? 'página lida' : 'páginas lidas'], days, rm.totalPages && rm.days > 1 && [oNum(Math.round(rm.totalPages / rm.days)), 'páginas por dia']]
      : [[`${rm.pct}%`, 'do livro'], rm.totalPages && [oNum(rm.currentPage), `de ${oNum(rm.totalPages)} páginas`], left > 0 ? [oNum(left), left === 1 ? 'página para o fim' : 'páginas para o fim'] : days]).filter(Boolean);
    return { b, read, pct: rm.pct, nums, stars: showStars && read && b.rating > 0 ? `★ ${oNum(b.rating, 1)}` : '', from: day(rm.startTag) && `Comecei em ${day(rm.startTag)}`, to: read ? day(rm.endTag) && `Terminei em ${day(rm.endTag)}` : '' };
  }
  // ---------- Livro único: o que contar da leitura ----------
  // items: {id, k (o que é), v (valor)}, do mais importante para o menos. O que não se sabe fica de fora, em vez de virar "—".
  // best: uma frase que só existe quando é verdade (releitura, o maior do ano, o lugar dele no ano).
  const factDay = (d, year) => `${d.day} de ${MONTHS_SHORT[d.month].toLowerCase()}${year ? ` de ${d.year}` : ''}`;
  function singleFacts(b, showStats, all = state.history?.of === state.booksAll ? state.history.all : state.booksAll || [], log = window.rbReadingLog?.() || {}) {
    const rm = getSingleReadingMetrics(b), read = !rm.isReading, key = window.rbBookKey?.(b), items = [], add = (id, k, v) => v && items.push({ id, k, v });
    const when = d => d.year * 416 + d.month * 32 + d.day, date = t => { const d = parseDateFlexible(t); return d?.day ? d : null; };
    const from = date(rm.startTag), to = read ? date(rm.endTag) : null, year = to?.year || (read && b.year) || null, days = n => `${oNum(n)} ${n === 1 ? 'dia' : 'dias'}`, perDay = n => `${oNum(n)} ${n === 1 ? 'pág' : 'págs'} por dia`;
    let best = '';
    if (showStats && read) {
      add('paginas', 'Páginas', rm.totalPages && oNum(rm.totalPages));
      if (to && from && when(from) < when(to)) add('quando', 'Quando li', from.year !== to.year ? `${factDay(from, true)} a ${factDay(to, true)}` : from.month !== to.month ? `${factDay(from)} a ${factDay(to)}` : `${from.day} a ${factDay(to)}`);
      else if (to) add('quando', 'Terminei em', factDay(to));
      add('dias', 'Duração', rm.days > 0 && days(rm.days));
      add('ritmo', 'Ritmo', rm.totalPages && rm.days > 1 && perDay(Math.max(1, Math.round(rm.totalPages / rm.days))));
      // O Foco soma todas as sessões do livro: só vira "tempo de leitura" se cobriu o livro quase todo, uma vez só.
      const f = log.focus?.[key]; add('tempo', 'Tempo de leitura', f && rm.totalPages && !(b.times > 1) && f.pages >= rm.totalPages * 0.9 && f.pages <= rm.totalPages * 1.1 && window.rbDur?.(f.sec));
      const same = new Map(); for (const x of all) if (x.readingState !== 'reading' && x.status !== 'currently-reading' && x.year && x.year === year) same.set(norm(x.title) + '::' + norm(x.author), x);
      const mine = norm(b.title) + '::' + norm(b.author), others = [...same].filter(([k]) => k !== mine).map(([, x]) => x), ends = others.map(x => date(x.dateFormatted));
      if (b.times > 1) best = `Minha ${b.times}ª leitura deste livro`;
      else if (others.length > 1 && rm.totalPages && others.every(x => x.pages > 0 && x.pages < rm.totalPages)) best = year === new Date().getFullYear() ? 'O maior livro do meu ano até agora' : `O maior livro do meu ${year}`;
      else if (to && others.length && ends.every(Boolean)) { const n = ends.filter(d => when(d) < when(to)).length + 1; if (!ends.some(d => when(d) === when(to))) best = n === 1 ? `Meu primeiro livro de ${year}` : `Meu ${n}º livro de ${year}`; }
    }
    if (showStats && !read) {
      const left = rm.totalPages - rm.currentPage, at = { pages: rm.totalPages, currentPage: rm.currentPage };
      // A mesma conta do Perfil: primeiro o tempo do Foco, depois as páginas por dia.
      const log14 = window.rbFinishEstimate?.(at, log.bookDays?.[key]), foco = window.rbFocusEstimate?.(at, log.focus?.[key]), e = foco?.date ? foco : log14;
      add('falta', left === 1 ? 'Falta' : 'Faltam', rm.totalPages && left > 0 && oPages(left));
      add('pagina', 'Página atual', rm.currentPage > 0 && (rm.totalPages ? `${oNum(rm.currentPage)} de ${oNum(rm.totalPages)}` : oNum(rm.currentPage)));
      if (e) add('fim', e.days < 2 ? 'Devo terminar' : 'Termino por volta de', e.days < 2 ? (e.days ? 'amanhã' : 'hoje') : factDay({ day: e.date.getUTCDate(), month: e.date.getUTCMonth(), year: e.date.getUTCFullYear() }, e.days >= 300));
      add('inicio', 'Comecei em', from && factDay(from)); add('ritmo', 'Meu ritmo', log14 && perDay(log14.pace)); add('ha', 'Lendo há', rm.days > 0 && days(rm.days));
      if (b.times > 1) best = `Minha ${b.times}ª leitura deste livro`;
    }
    add('genero', 'Gênero', b.genreResolved);
    return { b, read, pct: rm.pct, year, from: showStats && from ? factDay(from) : '', best, items };
  }
  // Os n primeiros, menos os que o modelo já mostra em outro lugar. Sem nenhum, sobra a situação do livro.
  const takeFacts = (f, n, ...skip) => { const l = f.items.filter(x => !skip.includes(x.id)).slice(0, n); return l.length ? l : [{ id: 'status', k: 'Situação', v: f.read ? 'Lido' : 'Lendo agora' }]; };
  // Título inteiro: ocupa até `lines` linhas e só depois diminui a letra. Devolve a altura usada.
  function fullTitle(c, text, x, y, maxW, size, lines, family, weight, min = size * 0.6) { text = globalThis.rbT ? rbT(text) : text;
    let sz = size; for (; ; sz--) { c.font = `${weight} ${sz}px ${family}`; if (sz <= min || fitsIn(c, text, maxW, lines)) break; }
    const ls = cutLines(c, text, maxW, lines); ls.forEach((l, i) => drawCleanText(c, l, x, y + i * sz * 1.15)); return ls.length * sz * 1.15;
  }
  function drawSingleOurs(c, s, showStats, showStars, compact = false) { // compact: story da saga em andamento, com título menor e capa maior
    ensureOursFonts();
    const { b, read, pct, nums, stars, from, to } = oBookFacts(s, showStats, showStars), genre = getBookGenre(b);
    oPaper(c, W, H, [[900, 230, O_RGB[0]], [120, 920, O_RGB[2]], [960, 1650, O_RGB[1]]]);
    const dy = nums.length ? 0 : 90, wave = oCurve([[-120, 1424 + dy], [330, 1364 + dy], [780, 1412 + dy], [1200, 1356 + dy]]);
    oBrand(c, OM, 110); oSign(c, W - OM, 131, 'right');
    oRich(c, read ? 'Livro *concluído.*' : 'Leitura em *andamento.*', OM, compact ? 206 : 226, OIN, compact ? 108 : 176, { title: true, maxLines: compact ? 1 : 2 });
    const cy = compact ? 860 : 945, ry = cy - 945; // centro da capa e quanto o bloco sobe no modo compacto
    // Página de revista: a capa grande de um lado, o livro do outro.
    const cw = compact ? 500 : 430, x = OM + 2 * oHalf(cw, 4) + 56, w = W - OM - x;
    // Mede o bloco do texto fora da tela para centralizar na altura da capa.
    const title = y => oRich(c, oPlain(b.title), x, y, w, 92, { title: true, maxLines: 4 }), th = title(-4000) + 4000, bh = th + (b.author ? 46 : 0) + (stars ? 76 : 0);
    const ty = cy + dy - bh / 2, up = Math.min(690 + ry + dy, ty - 92);
    // O fio sai de trás da capa e passa por cima do texto, seja qual for o tamanho do título.
    oThread(c, oCurve([[-160, 800 + ry + dy], [300, 840 + ry + dy], [x - 30, up + 10], [x + 190, up - 14], [1240, up + 20]]), W); oThread(c, wave, W);
    oCover(c, b, OM + oHalf(cw, 4), cy + dy, cw, -4, 0);
    const y = title(ty);
    if (genre) oLine(c, genre, x, ty - 26, w, 34, 24, z => oSerif(z, true), OC.sage);
    if (b.author) oLine(c, b.author, x, y + 40, w, 32, 22, z => oSans(z), OC.muted);
    if (stars) oText(c, stars, x, y + (b.author ? 112 : 66), oSerif(52), OC.sage);
    oBeads(c, wave, OM, W - OM, 20, 14, pct);
    if (from) oText(c, from, OM, 1486 + dy, oSans(28, 600), OC.muted);
    if (to) oText(c, to, W - OM, 1486 + dy, oSans(28, 600), OC.sage, 'right');
    if (!nums.length) return;
    if (compact) return oFootNums(c, nums, 1712);
    const [first, ...more] = nums, hw = Math.min(350, oInk(c, first[0], oSerif(230)));
    const xs = oSpread([Math.max(hw, oInk(c, first[1], oSerif(40, true))), ...more.map(([n, l]) => Math.max(oInk(c, n, oSerif(92)), oInk(c, l, oSans(28))))]);
    oLine(c, first[0], OM, 1712, 350, 230, 90, z => oSerif(z), OC.accent); oText(c, first[1], OM, 1770, oSerif(40, true), OC.accent);
    more.forEach(([n, l], i) => { oText(c, n, xs[i + 1], 1712, oSerif(92), OC.ink); oText(c, l, xs[i + 1], 1766, oSans(28), OC.muted); });
  }
  // Adesivo 3:1: o mesmo papel num cartão de cantos redondos, com fundo transparente em volta.
  function drawStickerOurs(c, s, showStats, showStars) {
    ensureOursFonts();
    const { b, read, pct, nums, stars, from, to } = oBookFacts(s, showStats, showStars), pad = 12, rad = 42, right = SW - 64;
    c.clearRect(0, 0, SW, SH);
    c.save(); oShadow(c, 22, 8, 'rgba(31,27,24,0.45)'); roundRect(c, pad, pad, SW - pad * 2, SH - pad * 2, rad, OC.bg); c.restore();
    roundRect(c, pad, pad, SW - pad * 2, SH - pad * 2, rad); c.save(); c.clip();
    oPaper(c, SW, SH, [[1350, 40, O_RGB[0]], [100, 420, O_RGB[2]], [1000, 620, O_RGB[1]]]);
    const wave = oCurve([[-60, 320], [250, 420], [640, 362], [1080, 392], [1600, 352]]); oThread(c, wave, SW);
    oCover(c, b, 208, 250, 258, -4, 0);
    const x = 400, hero = nums[0], hw = hero ? Math.max(Math.min(330, oInk(c, hero[0], oSerif(150))), oInk(c, hero[1], oSerif(34, true))) : 0, w = right - x - (hero ? hw + 56 : 0);
    oText(c, read ? 'Livro concluído' : 'Leitura em andamento', x, 88, oSerif(38, true), OC.accent);
    const y = oRich(c, oPlain(b.title), x, 106, w, 100, { title: true, maxLines: 2 });
    const sw = stars ? oInk(c, stars, oSerif(38)) + 28 : 0;
    if (stars) oText(c, stars, x, y + 42, oSerif(38), OC.sage);
    if (b.author) oLine(c, b.author, x + sw, y + 40, w - sw, 32, 22, z => oSans(z), OC.muted);
    if (hero) { oLine(c, hero[0], right, 250, 330, 150, 70, z => oSerif(z), OC.accent, 'right'); oText(c, hero[1], right, 298, oSerif(34, true), OC.accent, 'right'); }
    oBrand(c, right - 222, 50);
    oBeads(c, wave, x, right, 24, 11, pct);
    const ends = [from || (nums[1] && nums[1].join(' ')), to || (nums[2] && nums[2].join(' ')) || (from && nums[1] && nums[1].join(' '))];
    if (ends[0]) oText(c, ends[0], x, 456, oSans(30, 600), OC.muted);
    if (ends[1]) oText(c, ends[1], right, 456, oSans(30, 600), read ? OC.sage : OC.muted, 'right');
    c.restore();
  }

  // ---------- Saga concluída: todos os volumes juntos, no visual da Nossa Leitura ----------
  // Capas de 2 a 12 (saga é de 2 livros para cima): escolhe 1, 2 ou 3 fileiras, a que deixar as capas maiores. A fileira de cima fica com a metade maior.
  function oSagaCovers(c, books, top, bottom) {
    const n = books.length, gap = n <= 3 ? 40 : 28, vgap = 36, cap = [0, 460, 390][n] || 999;
    const fit = rows => { const per = Math.ceil(n / rows); return Math.min(cap, (OIN + 40 - (per - 1) * gap) / per, (bottom - top - (rows - 1) * vgap) / rows / 1.5); };
    let rows = 1; for (let r = 2; r <= 3 && r <= n; r++) if (fit(r) > fit(rows) + 1) rows = r;
    const w = fit(rows), h = w * 1.5, y0 = (top + bottom) / 2 - (rows * h + (rows - 1) * vgap) / 2 + h / 2;
    const counts = Array.from({ length: rows }, (_, r) => Math.ceil((n - r) / rows)); // 7 em 2 fileiras: 4 e 3
    for (let r = 0, k = 0; r < rows; r++) {
      const m = counts[r], x0 = W / 2 - (m * w + (m - 1) * gap) / 2 + w / 2;
      for (let i = 0; i < m; i++, k++) {
        const arc = rows === 1 && n > 2 ? Math.abs(i - (m - 1) / 2) ** 2 * w * 0.06 : 0;
        const b = books[k], x = x0 + i * (w + gap), y = y0 + r * (h + vgap) + arc, rot = [-4, 3, -2, 4, -3][k % 5];
        if (!b.lock) oCover(c, b, x, y, w, rot, k);
        else { c.save(); c.globalAlpha = 0.38; oCover(c, b, x, y, w, rot, k); c.restore(); oLockBadge(c, x, y, w, rot); } // volume que falta: apagado e com cadeado
        if (b.now) { const z = Math.max(18, w * 0.075); oPill(c, 'Lendo', x, y + h / 2 - z * 1.05, z, OC.sage, OC.bg, 'center'); }
      }
    }
  }
  // Cadeado no meio da capa de um volume que ainda falta, como na aba de sagas do perfil.
  function oLockBadge(c, cx, cy, w, rot) {
    const R = w * 0.17; c.save(); c.translate(cx, cy); c.rotate(rot * Math.PI / 180);
    c.beginPath(); c.arc(0, 0, R, 0, Math.PI * 2); c.fillStyle = 'rgba(31,27,24,0.62)'; c.fill();
    const bw = R * 0.92, bh = R * 0.66; roundRect(c, -bw / 2, -bh * 0.18, bw, bh, R * 0.12, OC.bg);
    c.beginPath(); c.arc(0, -bh * 0.18, bw * 0.3, Math.PI, 0); c.strokeStyle = OC.bg; c.lineWidth = R * 0.15; c.stroke();
    c.restore();
  }
  // Uma conta no fio para cada volume da saga: lidos cheios, o que está sendo lido (ou o último lido) verde e maior, os que faltam vazios.
  function oSagaBeads(c, yAt, books) {
    const n = books.length, r = n > 8 ? 13 : 15, big = books.findIndex(b => b.now) >= 0 ? books.findIndex(b => b.now) : books.map(b => !b.lock).lastIndexOf(true);
    for (let i = 0; i < n; i++) {
      const on = !books[i].lock, last = i === big, R = last ? r * 1.35 : r, x = OM + r * 1.35 + i * (OIN - r * 2.7) / (n - 1);
      c.beginPath(); c.arc(x, yAt(x), R, 0, Math.PI * 2); c.fillStyle = on ? (last ? OC.sage : OC.accent) : OC.bg; c.fill();
      c.strokeStyle = on ? OC.bg : OC.edge; c.lineWidth = on ? 5 : 4; c.stroke();
    }
  }
  // Os números do rodapé, mais contidos: o primeiro em destaque, os outros espalhados até a régua da direita.
  function oFootNums(c, nums, y) {
    if (!nums.length) return;
    const [first, ...more] = nums, hw = Math.min(330, oInk(c, first[0], oSerif(150)));
    // Números longos ("1 ano", "30 de 115") não cabem lado a lado: as letras diminuem até sobrar 32 px entre eles.
    const widths = k => [Math.max(hw * k, oInk(c, first[1], oSerif(34 * k, true))), ...more.map(([v, l]) => Math.max(oInk(c, v, oSerif(80 * k)), oInk(c, l, oSans(27 * k))))];
    let k = 1; while (k > 0.6 && widths(k).reduce((a, b) => a + b, 0) + 32 * more.length > OIN) k -= 0.02;
    const xs = oSpread(widths(k));
    oLine(c, first[0], OM, y, 330 * k, 150 * k, 70 * k, z => oSerif(z), OC.accent); oText(c, first[1], OM, y + 52, oSerif(34 * k, true), OC.accent);
    more.forEach(([v, l], i) => { oText(c, v, xs[i + 1], y, oSerif(80 * k), OC.ink); oText(c, l, xs[i + 1], y + 48 * k, oSans(27 * k), OC.muted); });
  }
  // No máximo 12 capas, as dos volumes mais recentes: até o que está sendo lido (ou o último lido), do mais recente para o mais antigo.
  // Quem leu menos de 12 vê também os próximos que faltam, com cadeado. As contas do rodapé continuam com a saga inteira.
  function sagaRecent(books, max = 12) {
    const end = Math.max(books.findIndex(b => b.now), books.map(b => !b.lock).lastIndexOf(true)), stop = Math.min(books.length, Math.max(end + 1, max));
    return books.slice(Math.max(0, stop - max), stop).reverse();
  }
  // sg: { name, author, books: [{ title, author, pages, coverImg, lock, now }], pages, days, from, to } (from/to em DD/MM/AAAA)
  // Saga em andamento: todos os volumes; lock = ainda falta (capa apagada com cadeado), now = sendo lido agora.
  function drawSagaOurs(c, sg) {
    const n = sg.books.length, read = sg.books.filter(b => !b.lock && !b.now).length, open = read < n, total = n, reading = sg.books.some(b => b.now);
    const day = t => { const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(t || ''); return m && MONTHS_SHORT[m[2] - 1] ? `${Number(m[1])} de ${MONTHS_SHORT[m[2] - 1].toLowerCase()} de ${m[3]}` : ''; };
    // Tempo: menos de 1 mês em dias, até 1 ano em meses, depois anos e meses ("1 ano" e "e 3 meses de leitura").
    const d = sg.days, dm = t => /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(t || ''), a = dm(sg.from), z = dm(sg.to);
    const mo = !d ? 0 : a && z ? (z[3] - a[3]) * 12 + (z[2] - a[2]) - (Number(z[1]) < Number(a[1]) ? 1 : 0) : Math.floor(d / 30.44);
    const yr = Math.floor(mo / 12), rest = mo % 12, mes = k => k === 1 ? 'mês' : 'meses';
    const time = !d ? null : mo < 1 ? [oNum(d), d === 1 ? 'dia de leitura' : 'dias de leitura']
      : yr < 1 ? [oNum(mo), `${mes(mo)} de leitura`]
      : [`${oNum(yr)} ${yr === 1 ? 'ano' : 'anos'}`, rest ? `e ${oNum(rest)} ${mes(rest)} de leitura` : 'de leitura'];
    const nums = [sg.pages && [oNum(sg.pages), 'páginas lidas'], time, open ? [`${oNum(read)} de ${oNum(total)}`, read === 1 ? 'livro lido' : 'livros lidos'] : [oNum(n), n === 1 ? 'livro' : 'livros']].filter(Boolean);
    const from = day(sg.from) && `Comecei em ${day(sg.from)}`, to = reading ? 'Leitura em andamento' : day(sg.to) && `${open ? 'Último lido em' : 'Terminei em'} ${day(sg.to)}`;
    oPaper(c, W, H, [[900, 230, O_RGB[0]], [120, 920, O_RGB[2]], [960, 1650, O_RGB[1]]]);
    const wave = oCurve([[-120, 1478], [330, 1430], [780, 1468], [1200, 1420]]);
    oBrand(c, OM, 110); oSign(c, W - OM, 131, 'right');
    oRich(c, open ? 'Saga em *andamento.*' : 'Saga *concluída.*', OM, 206, OIN, 108, { title: true, maxLines: 1 });
    oLine(c, oPlain(sg.name), OM, 402, OIN, 56, 34, z => oSerif(z), OC.ink);
    if (sg.author) oLine(c, sg.author, OM, 448, OIN, 30, 22, z => oSans(z), OC.muted);
    // O fio passa por trás das capas, como na Nossa Leitura.
    oThread(c, oCurve([[-160, 820], [300, 930], [780, 1060], [1240, 990]]), W); oThread(c, wave, W);
    const shown = sagaRecent(sg.books);
    oSagaCovers(c, shown, 520, 1390);
    oSagaBeads(c, wave, [...shown].reverse()); // o fio segue a leitura: do mais antigo até o mais recente, que fica verde
    if (from) oText(c, from, OM, 1542, oSans(27, 600), OC.muted);
    if (to) oText(c, to, W - OM, 1542, oSans(27, 600), OC.sage, 'right');
    oFootNums(c, nums, 1738);
  }

  function getTemplatesForOccasion(occasion, singleBook = null) {
    if (occasion === 'ours') return oursTemplates();
    const base = TEMPLATES_BY_OCCASION[occasion] || [];
    if (occasion !== 'single') return base;
    const isSticker = state.singleFormat === 'sticker';
    const mappedBase = isSticker ? STICKER_TEMPLATES.map(t => ({ ...t, name: `${t.name} (Adesivo)`, sub: `Adesivo 3:1 • ${t.sub}` })) : base;
    const spec = getSpecialBookForBook(singleBook);
    if (!spec) return mappedBase;
    return [
      ...mappedBase,
      {
        id: `especial-${spec.id}`, name: `${String(mappedBase.length + 1).padStart(2, '0')} ★ ${spec.shortTitle}`, title: 'Livro Único',
        sub: `${isSticker ? 'Adesivo 3:1 bônus: ' : 'Modelo bônus exclusivo: '}${spec.title}`,
        isBonus: true, specialSpec: spec
      }
    ];
  }
  function buildSpecialPreviewStats(spec) {
    return {
      occasion: 'single',
      singleBook: {
        title: spec.title, author: spec.author, pages: spec.pages, currentPage: spec.pages, days: spec.days,
        rating: 5, genreResolved: spec.genre, startDateFormatted: '27/11/2026', dateFormatted: '06/12/2026',
        readingState: 'finished', year: 2026, isbns: spec.isbns
      },
      readerName: ''
    };
  }
  function preloadSpecialArt(spec, useStickerArt = false) {
    const url = (useStickerArt && spec?.stickerArtUrl) ? spec.stickerArtUrl : spec?.artUrl;
    if (!spec || !url) return Promise.resolve(null);
    const cached = state.specialArtCache.get(url);
    if (cached && cached.img) return Promise.resolve(cached.img);
    if (cached && cached.promise) return cached.promise;
    const promise = loadCorsImage(url).then((img) => {
      state.specialArtCache.set(url, { img, promise: null });
      if (img) {
        if (typeof renderIntroFanCanvases === 'function') renderIntroFanCanvases();
        if (typeof renderHomeStickerCanvases === 'function') renderHomeStickerCanvases();
        if (typeof renderRealShowcaseCanvases === 'function' && (demoLanding.showcaseFilter === 'special' || demoLanding.showcaseFilter === 'sticker' || demoLanding.showcaseFilter === 'all')) {
          renderRealShowcaseCanvases();
        }
        if (previewModal && !previewModal.classList.contains('hidden') && modalContext.specialSpec?.id === spec.id) {
          if (modalContext.isSticker) renderSingleStickerTemplate(modalCtx, 5, buildSpecialPreviewStats(spec), true, true, spec);
          else if (modalContext.occasion === 'special') renderSpecialBookTemplate(modalCtx, buildSpecialPreviewStats(spec), spec, true, true);
        }
        if (state.stats) { renderAllThumbnails(); renderMainStory(); }
      }
      return img;
    });
    state.specialArtCache.set(url, { img: null, promise });
    return promise;
  }
  function getSpecialArtImgSync(spec, useStickerArt = false) {
    if (!spec) return null;
    const url = (useStickerArt && spec.stickerArtUrl) ? spec.stickerArtUrl : spec.artUrl;
    if (!url) return null;
    const cached = state.specialArtCache.get(url);
    if (cached && cached.img) return cached.img;
    preloadSpecialArt(spec, useStickerArt);
    return null;
  }

  // Goodreads (pelo nosso servidor, /api/cover): capa da edição exata do ISBN.
  // Sem ISBN, pelo nome e autor. Se ele limitar o acesso (3 falhas seguidas), fica 1 minuto de fora e a busca segue nas outras fontes sem esperar.
  let grFails = 0, grPause = 0;
  const tryGoodreads = isbn => askGoodreads(`isbn=${encodeURIComponent(isbn)}`);
  const tryGoodreadsName = (title, author) => askGoodreads(`title=${encodeURIComponent(title)}&author=${encodeURIComponent(author && author !== 'Autor Desconhecido' ? author : '')}`);
  async function askGoodreads(query) {
    if (Date.now() < grPause) return null;
    try {
      const ctrl = new AbortController(), t = setTimeout(() => ctrl.abort(), 9000);
      const res = await fetch(`/api/cover?${query}`, { signal: ctrl.signal }).catch(() => null);
      clearTimeout(t);
      if (!res || res.status >= 500 || res.status === 429) { if (++grFails >= 3) { grFails = 0; grPause = Date.now() + 60000; } return null; }
      grFails = 0; if (!res.ok) return null;
      const { url } = await res.json(), ci = url ? await loadCorsImage(url) : null;
      return ci ? { source: 'Goodreads', title: '', author: '', pages: 0, genre: '', coverImg: ci, coverUrl: url } : null;
    } catch (_) { return null; }
  }
  // AlicerceLabs (catálogo brasileiro). Sem chave: 4 consultas por hora por aparelho; ao bater o limite, pausa até liberar.
  let alicerceOffUntil = 0;
  async function tryAlicerce(isbn) {
    if (Date.now() < alicerceOffUntil) return null;
    try {
      const ctrl = new AbortController(), t = setTimeout(() => ctrl.abort(), 6000);
      const res = await fetch(`https://api.alicercelabs.com.br/api/v1/isbn/${encodeURIComponent(isbn)}`, { signal: ctrl.signal, referrerPolicy: 'no-referrer' });
      clearTimeout(t);
      if (res.status === 429) { alicerceOffUntil = Date.now() + (Number(res.headers.get('Retry-After')) || 3600) * 1000; return null; }
      if (!res.ok) return null;
      const d = (await res.json()).data || {}, cu = d.capa_url || '', ci = cu ? await loadCorsImage(cu) : null;
      return { source: 'AlicerceLabs', title: d.titulo || '', author: (d.autores || [])[0] || '', pages: Number(d.paginas || 0), genre: '', coverImg: ci, coverUrl: ci ? cu : '' };
    } catch (_) { return null; }
  }
  async function tryBrasilAPI(isbn) {
    try {
      const ctrl = new AbortController(), t = setTimeout(() => ctrl.abort(), 3800);
      const res = await fetch(`https://brasilapi.com.br/api/isbn/v1/${encodeURIComponent(isbn)}`, { signal: ctrl.signal });
      clearTimeout(t); if (!res.ok) return null;
      const d = await res.json(), cu = d.cover_url || '', ci = cu ? await loadCorsImage(cu) : null;
      return { source: 'BrasilAPI (CBL)', title: d.title || '', author: Array.isArray(d.authors) ? (d.authors[0] || '') : '', pages: Number(d.page_count || 0), genre: translateGenre(Array.isArray(d.subjects) ? d.subjects[0] : ''), synopsis: d.synopsis || '', language: 'pt', coverImg: ci, coverUrl: ci ? cu : '' };
    } catch (_) { return null; }
  }
  // Google Books sem chave divide uma cota diária com o mundo todo e costuma recusar (429). Recusou: para de perguntar por 10 minutos.
  let googleOffUntil = 0;
  const googleRefused = res => { if (res.status === 429) googleOffUntil = Date.now() + 600000; return !res.ok; };
  async function tryGoogleBooks(isbn, ptOnly = false) {
    if (Date.now() < googleOffUntil) return null;
    try {
      const ctrl = new AbortController(), t = setTimeout(() => ctrl.abort(), 3800);
      const langParam = ptOnly ? '&langRestrict=pt' : '';
      const res = await fetch(`https://www.googleapis.com/books/v1/volumes?q=isbn:${encodeURIComponent(isbn)}${langParam}`, { signal: ctrl.signal });
      clearTimeout(t); if (googleRefused(res)) return null;
      const json = await res.json(), items = json.items || [];
      // Só vale a edição que tem exatamente este ISBN (a busca do Google às vezes devolve outra edição).
      const want = String(isbn).replace(/[^0-9X]/gi, '').toUpperCase();
      const sameIsbn = it => (it.volumeInfo?.industryIdentifiers || []).some(x => String(x.identifier).replace(/[^0-9X]/gi, '').toUpperCase() === want);
      const exact = items.filter(sameIsbn);
      const chosen = ptOnly ? exact.find(it => /^pt/i.test(it.volumeInfo?.language || '')) : exact[0];
      const info = chosen ? chosen.volumeInfo : null; if (!info) return null;
      let cu = '', ci = null;
      if (info.imageLinks) { cu = (info.imageLinks.thumbnail || info.imageLinks.smallThumbnail || '').replace(/^http:\/\//i, 'https://').replace('&edge=curl', ''); ci = cu ? await loadCorsImage(cu) : null; }
      return { source: 'Google Books', title: info.title || '', author: Array.isArray(info.authors) ? (info.authors[0] || '') : '', pages: Number(info.pageCount || 0), genre: translateGenre(Array.isArray(info.categories) ? info.categories[0] : ''), synopsis: info.description || '', language: info.language || '', coverImg: ci, coverUrl: ci ? cu : '' };
    } catch (_) { return null; }
  }
  async function tryAppleBooks(isbn) {
    for (const country of ['br', 'us']) {
      try {
        const ctrl = new AbortController(), t = setTimeout(() => ctrl.abort(), 3200);
        const res = await fetch(`https://itunes.apple.com/lookup?isbn=${encodeURIComponent(isbn)}&country=${country}`, { signal: ctrl.signal });
        clearTimeout(t); if (!res.ok) continue;
        const item = (await res.json()).results?.[0]; if (!item) continue;
        const art = (item.artworkUrl100 || item.artworkUrl60 || '').replace('100x100bb', '600x600bb'), ci = art ? await loadCorsImage(art) : null;
        return { source: 'Apple Books', title: item.trackName || '', author: item.artistName || '', pages: 0, genre: translateGenre(Array.isArray(item.genres) ? item.genres[0] : ''), coverImg: ci, coverUrl: ci ? art : '' };
      } catch (_) {}
    }
    return null;
  }
  async function tryOpenLibrary(isbn) {
    let genre = '', title = '', author = '', pages = 0, coverImg = null, coverUrl = '';
    for (const sz of ['L', 'M']) { const u = `https://covers.openlibrary.org/b/isbn/${encodeURIComponent(isbn)}-${sz}.jpg?default=false`, img = await loadCorsImage(u); if (img) { coverImg = img; coverUrl = u; break; } }
    try {
      const ctrl = new AbortController(), t = setTimeout(() => ctrl.abort(), 3800);
      const res = await fetch(`https://openlibrary.org/api/books?bibkeys=ISBN:${encodeURIComponent(isbn)}&format=json&jscmd=data`, { signal: ctrl.signal });
      clearTimeout(t);
      if (res.ok) {
        const entry = (await res.json())[`ISBN:${isbn}`];
        if (entry) {
          if (entry.subjects?.[0]) genre = translateGenre(entry.subjects[0].name);
          if (entry.title) title = entry.title;
          if (entry.authors?.[0]) author = entry.authors[0].name;
          if (entry.number_of_pages) pages = Number(entry.number_of_pages);
          if (!coverImg && entry.cover) { const cu = entry.cover.large || entry.cover.medium || '', img = cu ? await loadCorsImage(cu) : null; if (img) { coverImg = img; coverUrl = cu; } }
        }
      }
    } catch (_) {}
    if (!coverImg && !genre && !title) return null;
    return { source: 'Open Library', title, author, pages, genre, coverImg, coverUrl };
  }

  async function searchGoogleBooksByTitle(query) {
    if (Date.now() < googleOffUntil) return [];
    try {
      const ctrl = new AbortController(), t = setTimeout(() => ctrl.abort(), 3800);
      const res = await fetch(`https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(query)}&maxResults=8&printType=books`, { signal: ctrl.signal });
      clearTimeout(t); if (googleRefused(res)) return [];
      const json = await res.json();
      return (json.items || []).map(item => {
        const info = item.volumeInfo || {}, ids = info.industryIdentifiers || [];
        const raw13 = ids.find(x => x.type === 'ISBN_13')?.identifier || '', raw10 = ids.find(x => x.type === 'ISBN_10')?.identifier || '';
        const pair = extractIsbnPair(raw10, raw13), rawCover = info.imageLinks ? (info.imageLinks.thumbnail || info.imageLinks.smallThumbnail || '') : '';
        return {
          title: info.title || '', author: Array.isArray(info.authors) ? (info.authors[0] || 'Autor Desconhecido') : 'Autor Desconhecido',
          pages: Number(info.pageCount || 0), genre: translateGenre(Array.isArray(info.categories) ? info.categories[0] : ''),
          isbn10: pair.isbn10, isbn13: pair.isbn13, isbns: pair.list,
          coverUrl: rawCover.replace(/^http:\/\//i, 'https://').replace('&edge=curl', ''), source: 'Google Books'
        };
      }).filter(b => b.title);
    } catch (_) { return []; }
  }
  async function searchAppleBooksByTitle(query) {
    try {
      const ctrl = new AbortController(), t = setTimeout(() => ctrl.abort(), 3200);
      const res = await fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(query)}&entity=ebook&country=br&limit=6`, { signal: ctrl.signal });
      clearTimeout(t); if (!res.ok) return [];
      const json = await res.json();
      return (json.results || []).map(item => ({
        title: item.trackName || '', author: item.artistName || 'Autor Desconhecido', pages: 0,
        genre: translateGenre(item.primaryGenreName || (Array.isArray(item.genres) ? item.genres[0] : '')),
        isbn10: '', isbn13: '', isbns: [],
        coverUrl: (item.artworkUrl100 || item.artworkUrl60 || '').replace('100x100bb', '600x600bb'), source: 'Apple Books'
      })).filter(b => b.title);
    } catch (_) { return []; }
  }
  async function searchOpenLibraryByTitle(query) {
    try {
      const ctrl = new AbortController(), t = setTimeout(() => ctrl.abort(), 3800);
      const res = await fetch(`https://openlibrary.org/search.json?q=${encodeURIComponent(query)}&limit=6&fields=title,author_name,number_of_pages_median,cover_i,isbn,subject`, { signal: ctrl.signal });
      clearTimeout(t); if (!res.ok) return [];
      const json = await res.json();
      return (json.docs || []).map(doc => {
        const rawIsbn = Array.isArray(doc.isbn) ? doc.isbn.find(x => /^\d{10,13}$/.test(String(x).replace(/[-\s]/g, ''))) || doc.isbn[0] : '';
        const pair = extractIsbnPair(rawIsbn, rawIsbn);
        const coverUrl = doc.cover_i ? `https://covers.openlibrary.org/b/id/${doc.cover_i}-L.jpg?default=false` : (pair.isbn13 ? `https://covers.openlibrary.org/b/isbn/${pair.isbn13}-L.jpg?default=false` : '');
        return {
          title: doc.title || '', author: Array.isArray(doc.author_name) ? (doc.author_name[0] || 'Autor Desconhecido') : 'Autor Desconhecido',
          pages: Number(doc.number_of_pages_median || 0), genre: translateGenre(Array.isArray(doc.subject) ? doc.subject[0] : ''),
          isbn10: pair.isbn10, isbn13: pair.isbn13, isbns: pair.list, coverUrl, source: 'Open Library'
        };
      }).filter(b => b.title);
    } catch (_) { return []; }
  }
  // Congruência: um resultado só vale se o título for o mesmo livro (evita capa de outro livro do mesmo autor)
  const TITLE_STOPWORDS = new Set(['o','a','os','as','de','do','da','dos','das','e','um','uma','the','of','and','em','no','na','to','livro','volume','vol','edicao','ed']);
  function titleTokens(str) {
    return String(str || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/\s*[:\-–—(].*$/, '') // ignora subtítulo
      .split(/[^a-z0-9]+/).filter(w => w && !TITLE_STOPWORDS.has(w));
  }
  function titlesMatch(a, b) {
    const ta = titleTokens(a), tb = titleTokens(b);
    if (!ta.length || !tb.length) return false;
    const ja = ta.join(''), jb = tb.join('');
    if (ja === jb || ja.includes(jb) || jb.includes(ja)) return true;
    const setB = new Set(tb), common = ta.filter(w => setB.has(w)).length;
    return common / Math.min(ta.length, tb.length) >= 0.75;
  }

  // Busca de livros: primeiro a do site (Hardcover, edição em português); se não achar, Google Books + Open Library.
  const askHardcover = (qs, ed = '') => {
    const ctrl = new AbortController(), t = setTimeout(() => ctrl.abort(), 40000);
    return fetch(`/api/search?${qs.map(q => `q=${encodeURIComponent(q)}`).join('&')}${ed}`, { credentials: 'same-origin', signal: ctrl.signal }).then(r => r.ok ? r.json() : null).catch(() => null).finally(() => clearTimeout(t));
  };
  // O catálogo limita as consultas por minuto: na importação vai um pedido por vez, com até 6 buscas; as outras esperam na fila.
  // Livro do nosso catálogo que está sem capa: pergunta ao Goodreads pelo ISBN, sem segurar a busca mais que 3 segundos.
  const missingCovers = list => Promise.race([new Promise(ok => setTimeout(ok, 3000)), Promise.all(list.filter(b => b.source === 'RetroBook' && !b.coverUrl && b.isbn13).slice(0, 8)
    .map(async b => { b.coverUrl = (await tryGoodreads(b.isbn13))?.coverUrl || ''; }))]);
  // Os livros que têm ISBN no nosso catálogo, numa pergunta só: Map(livro -> dados certos). Fora do ar: Map vazio e a importação segue com as outras fontes.
  async function askCatalog(books) {
    const out = new Map(), ask = books.filter(b => b.isbns.length);
    for (let i = 0; i < ask.length; i += 500) {
      const part = ask.slice(i, i + 500), ctrl = new AbortController(), t = setTimeout(() => ctrl.abort(), 9000);
      const d = await fetch('/api/catalogo', { method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: ctrl.signal, body: JSON.stringify({ books: part.map(b => ({ isbn: b.isbn13 || b.isbns[0], author: b.author === 'Autor Desconhecido' ? '' : b.author || '' })) }) }).then(r => r.ok ? r.json() : null).catch(() => null);
      clearTimeout(t); (d?.books || []).forEach((c, n) => c && out.set(part[n], c));
    }
    return out;
  }
  const hcQueue = []; let hcBusy = false;
  const flushHardcover = async () => {
    if (hcBusy) return;
    hcBusy = true; await new Promise(ok => setTimeout(ok, 60)); // junta as buscas feitas quase no mesmo instante
    while (hcQueue.length) {
      const jobs = hcQueue.splice(0, 6), d = await askHardcover(jobs.map(j => j.q));
      const lists = jobs.map((_, n) => (jobs.length > 1 ? d?.lists?.[n] : d?.books) || []);
      if (jobs.length === 1) await missingCovers(lists[0]);
      jobs.forEach((j, n) => j.done(lists[n]));
    }
    hcBusy = false;
  };
  window.rbSearchHardcover = (q, editions) => editions ? askHardcover([q], '&ed=1').then(d => d?.books || []) : new Promise(done => { hcQueue.push({ q, done }); flushHardcover(); });
  // Páginas pelo ISBN, quando o CSV não traz: catálogo do site (Hardcover, edição exata), depois BrasilAPI, Google Books e Open Library.
  window.rbFindPages = async isbns => {
    const list = (isbns || []).filter(x => /^\d{13}$/.test(x)).concat((isbns || []).filter(x => !/^\d{13}$/.test(x))).slice(0, 3);
    for (const [n, i] of list.entries()) {
      const meta = state.isbnMeta.get(i); if (meta?.pages) return meta.pages;
      if (n === 0) { const hc = (await window.rbSearchHardcover(i))[0]; if (hc?.pages) return hc.pages; }
      for (const fn of [tryBrasilAPI, tryGoogleBooks, tryOpenLibrary]) { const r = await fn(i).catch(() => null); if (r?.pages) return r.pages; }
    }
    return 0;
  };
  // Livro sem ISBN (importação): acha a edição pelo nome (catálogo do site, Google Books, Open Library) para buscar capa e páginas pelo ISBN.
  // “Love Hina #20” só aceita resultado que também diga 20: capa de outro volume é pior que nenhuma.
  const sameVolume = (found, title) => { const nums = t => (String(t || '').match(/\d+/g) || []).map(Number), has = nums(found); return nums(title).every(n => has.includes(n)); };
  window.rbFindEdition = async (title, author) => {
    const clean = String(title || '').replace(/\s*\([^)]*\)/g, '').trim(); if (!clean) return null;
    const au = author && author !== 'Autor Desconhecido' ? author.trim() : '', q = au ? `${clean} ${au}` : clean;
    const last = t => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z ]/g, ' ').trim().split(/\s+/).pop();
    const sameAuthor = c => !au || !c.author || c.author === 'Autor Desconhecido' || last(c.author) === last(au);
    const hc = await window.rbSearchHardcover(q);
    let hits = hc.filter(c => titlesMatch(c.title, clean) && sameVolume(c.title, clean) && sameAuthor(c) && (c.isbns || []).length);
    if (!hits.length) { const [gb, ol] = await Promise.all([searchGoogleBooksByTitle(q), searchOpenLibraryByTitle(q)]); hits = [...gb, ...ol].filter(c => titlesMatch(c.title, clean) && sameVolume(c.title, clean) && sameAuthor(c) && (c.isbns || []).length); }
    const e = hits[0]; if (!e) return null;
    const pair = extractIsbnPair(e.isbn10 || '', e.isbn13 || e.isbns[0] || '');
    return { isbns: pair.list.length ? pair.list : e.isbns, isbn13: pair.isbn13, isbn10: pair.isbn10, pages: Number(e.pages) || 0, coverUrl: e.coverUrl || '' };
  };
  // Última opção para um ISBN: o cadastro brasileiro (CBL). Às vezes vem sem capa ou sem páginas.
  window.rbIsbnBR = async q => {
    const i = String(q).replace(/[-\s]/g, '').toUpperCase(); if (!/^(97[89])?\d{9}[\dX]$/.test(i)) return [];
    const b = await tryBrasilAPI(i);
    return b?.title ? [{ ...b, isbn13: i.length === 13 ? i : '', isbn10: i.length === 10 ? i : '', isbns: [i] }] : [];
  };
  // Busca por ISBN (10 ou 13, com ou sem hífen): o catálogo do site com as duas formas do código, depois BrasilAPI, Google Books, Open Library e Apple.
  // Junta o que cada fonte achou num livro só. Não é ISBN: null.
  window.rbLookupIsbn = async q => {
    const raw = String(q || '').replace(/[-\s.]/g, '').toUpperCase(); if (!/^(97[89])?\d{9}[\dX]$/.test(raw)) return null;
    const { isbn10, isbn13, list } = extractIsbnPair(raw.length === 10 ? raw : '', raw.length === 13 ? raw : '');
    const hc = await askHardcover(list).then(d => (list.length > 1 ? (d?.lists || []).flat() : d?.books) || [], () => []);
    if (hc[0]?.title) { await missingCovers(hc.slice(0, 1)); return [{ ...hc[0], isbn10, isbn13, isbns: list }]; }
    const tries = await Promise.all(list.flatMap(i => [tryBrasilAPI, tryGoogleBooks, tryOpenLibrary, tryAppleBooks].map(f => f(i).catch(() => null))));
    const got = tries.filter(r => r?.title); if (!got.length) return [];
    const first = k => (got.find(r => r[k]) || {})[k] || '';
    return [{ title: got[0].title, author: first('author'), pages: Number(first('pages')) || 0, genre: first('genre'), coverUrl: first('coverUrl'), isbn10, isbn13, isbns: list, source: got[0].source }];
  };
  window.rbSearchBooks = async q => {
    const hc = await window.rbSearchHardcover(q);
    if (hc.length) return hc.slice(0, 8).map(b => ({ ...b, genre: b.source === 'RetroBook' ? b.genre : b.genre && translateGenre(b.genre) })); // o catálogo responde em inglês
    const [gb, ol] = await Promise.all([searchGoogleBooksByTitle(q), searchOpenLibraryByTitle(q)]);
    if (!gb.length && !ol.length) return window.rbIsbnBR(q);
    const seen = new Set();
    return [...gb, ...ol].filter(b => { const k = norm(b.title) + '::' + norm(b.author); if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, 8);
  };
  // Para o lápis do perfil: capas de todas as fontes. Primeiro pelo ISBN (Goodreads, BrasilAPI, Google, Open Library, Apple, Alicerce, Hardcover);
  // só sem nenhuma capa pelo ISBN busca pelo nome (Hardcover, Google, Open Library, Apple), e os ISBNs achados pelo nome passam pelas fontes de ISBN.
  // onUpdate(lista) é chamado a cada fonte que responde, para a grade ir enchendo. loose: busca digitada pela pessoa (sem filtro de título).
  window.rbFindCovers = async (isbn, title, author, onUpdate, loose) => {
    const out = [], seen = new Set(), tried = new Set(), push = () => onUpdate && onUpdate(out.slice().sort((a, b) => b.exact - a.exact));
    const add = (url, source, exact) => { if (url && !seen.has(url)) { seen.add(url); out.push({ url, source, exact }); } };
    const pair = raw => { const d = String(raw || '').replace(/[^0-9X]/gi, '').toUpperCase(); return d.length === 10 || d.length === 13 ? extractIsbnPair(d.length === 10 ? d : '', d.length === 13 ? d : '').list : []; };
    const own = pair(isbn);
    const byIsbn = (i, exact, all) => { if (tried.has(i)) return Promise.resolve(); tried.add(i);
      const fs = [tryGoodreads, tryBrasilAPI, tryGoogleBooks, tryOpenLibrary, tryAppleBooks]; if (all) fs.push(tryAlicerce);
      return Promise.all(fs.map(f => f(i).then(r => { add(r?.coverUrl, r?.source, exact); push(); }, () => {}))); };
    const jobs = own.map(i => byIsbn(i, true, true));
    if (own.length) jobs.push(window.rbSearchHardcover(own[0]).then(l => { l.forEach(c => add(c.coverUrl, c.source, true)); push(); }, () => {}));
    // Primeiro só pelo ISBN do livro; o nome só entra se o ISBN não achar nenhuma capa.
    if (own.length && title) { await Promise.all(jobs); jobs.length = 0; if (out.length) { push(); return out.sort((a, b) => b.exact - a.exact); } }
    if (title) {
      const clean = title.replace(/\s*\([^)]*\)/g, '').trim(), q = author ? `${clean} ${author}` : clean;
      const fits = c => c.coverUrl && (loose || titlesMatch(c.title, clean));
      const [hc, gb, ol, ap] = await Promise.all([window.rbSearchHardcover(q), searchGoogleBooksByTitle(q), searchOpenLibraryByTitle(q), searchAppleBooksByTitle(q)]);
      const hits = [...hc, ...gb, ...ol, ...ap].filter(c => loose ? c.title : titlesMatch(c.title, clean));
      hits.filter(fits).slice(0, 20).forEach(c => add(c.coverUrl, c.source, (c.isbns || []).some(i => own.includes(i))));
      push();
      // Edições achadas pelo nome: as fontes de ISBN (Goodreads, BrasilAPI…) costumam ter a capa certa de cada uma.
      const more = [...new Set(hits.flatMap(c => (c.isbns || []).filter(i => /^\d{13}$/.test(i))))].filter(i => !own.includes(i)).slice(0, 5);
      more.forEach((i, n) => jobs.push(byIsbn(i, false, n === 0 && !own.length)));
    }
    await Promise.all(jobs);
    push();
    return out.sort((a, b) => b.exact - a.exact);
  };
  // Imagem do canvas em WebP (bem mais leve); navegador sem WebP no canvas (Safari antigo) cai para JPEG.
  window.rbWebp = (c, q = 0.82) => new Promise(r => c.toBlob(b => b && b.type === 'image/webp' ? r(b) : c.toBlob(r, 'image/jpeg', 0.86), 'image/webp', q));
  // Versão pequena da capa para mostrar em listas (a grande fica para os stories). Goodreads/Amazon: 286 KB -> ~21 KB.
  window.rbThumb = url => !url ? url : url
    .replace(/^(https:\/\/(?:m\.media-amazon\.com|i\.gr-assets\.com|images-na\.ssl-images-amazon\.com)\/images\/.*\/\d+)\.(jpe?g|png)$/i, '$1._SY300_.$2')
    .replace(/^(https:\/\/covers\.openlibrary\.org\/b\/\w+\/[^/?]+)-L\.jpg/, '$1-M.jpg')
    .replace(/\/600x600bb\./, '/300x300bb.');
  // Capa escolhida na busca -> 400 × 600 (preenchendo), pronto para salvar como capa trocada.
  window.rbCoverBlob = async url => {
    const img = await loadCorsImage(url); if (!img) return null;
    const c = document.createElement('canvas'); c.width = 400; c.height = 600;
    const k = Math.max(400 / img.naturalWidth, 600 / img.naturalHeight), w = img.naturalWidth * k, h = img.naturalHeight * k;
    c.getContext('2d').drawImage(img, (400 - w) / 2, (600 - h) / 2, w, h);
    return window.rbWebp(c);
  };

  async function findCoverByTitleFallback(title, author) {
    if (!title) return null;
    const cleanTitle = title.replace(/\s*\([^)]*\)/g, '').trim(), authorClean = author && author !== 'Autor Desconhecido' ? author.trim() : '';
    const q = authorClean ? `${cleanTitle} ${authorClean}` : cleanTitle;
    const gr = await tryGoodreadsName(title, author);
    if (gr) return { coverImg: gr.coverImg, coverUrl: gr.coverUrl, coverSource: gr.source, genre: '', pages: 0 };
    const sameBook = (c) => c.coverUrl && titlesMatch(c.title, cleanTitle) && sameVolume(c.title, cleanTitle);
    const [hc, gb, ap, ol] = await Promise.all([window.rbSearchHardcover(q), searchGoogleBooksByTitle(q), searchAppleBooksByTitle(q), searchOpenLibraryByTitle(q)]);
    let candidates = [...hc, ...gb, ...ap, ...ol].filter(sameBook);
    if (!candidates.length && authorClean) {
      const [gb2, ol2] = await Promise.all([searchGoogleBooksByTitle(cleanTitle), searchOpenLibraryByTitle(cleanTitle)]);
      candidates = [...gb2, ...ol2].filter(sameBook);
    }
    for (const cand of candidates.slice(0, 5)) {
      const img = await loadCorsImage(cand.coverUrl);
      if (img) return { coverImg: img, coverUrl: cand.coverUrl, coverSource: cand.source, genre: cand.genre, pages: cand.pages };
    }
    return null;
  }

  // Capa genérica elegante (cor estável derivada do título) — usada quando não há capa confiável
  const GENERIC_COVER_PALETTES = [
    ['#2D231E', '#161311', '#E9B872'], ['#1E2A44', '#0E1526', '#9FC3F0'], ['#3B1F2B', '#1A0C12', '#F2A7B8'],
    ['#1F3A2E', '#0C1C15', '#A8DCC0'], ['#43301B', '#1E140A', '#F0C987'], ['#2A2140', '#120D1E', '#C9B6F2']
  ];
  function genericCoverHTML(title, author) {
    let h = 0; for (const ch of String(title)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    const [c1, c2, ac] = GENERIC_COVER_PALETTES[h % GENERIC_COVER_PALETTES.length];
    return `<div class="lucky-cover-fallback" style="--c1:${c1};--c2:${c2};--ac:${ac}"><span class="lcf-mark">RetroBook</span><strong>${escapeHtml(title)}</strong><span class="lcf-rule"></span><span class="lcf-author">${escapeHtml(author || '')}</span></div>`;
  }
  // ---------- Capas do Menu ----------
  const newCard = () => { const d = document.createElement('div'); d.className = 'mn-carta'; d.innerHTML = '<div class="mn-capa"></div>'; return d; };
  function setCover(card, b) {
    const box = card.querySelector('.mn-capa'); box.innerHTML = genericCoverHTML(b.title, b.author);
    if (!b.coverUrl) return;
    const img = new Image(); img.alt = ''; img.referrerPolicy = 'no-referrer';
    img.onload = () => { if (img.naturalWidth > 40 && box.isConnected) box.append(img); };
    img.src = b.coverUrl;
  }
  // Capas da própria pessoa, com imagem primeiro; faltando, completa com livros da lista.
  const fanBooks = () => {
    const mine = shuffleArray(window.rbMyBooks?.() || []).map(b => ({ title: b.title, author: b.author, coverUrl: window.rbThumb(b.coverUrl || '') }));
    return [...mine.filter(b => b.coverUrl), ...mine.filter(b => !b.coverUrl), ...shuffleArray(PT_LUCKY_CATALOG)].slice(0, 9);
  };
  document.querySelector('.mn-story-tela span').style.animationDelay = `-${Math.floor(Math.random() * 30) * 3}s`; // cada visita começa num modelo diferente
  let fanOf = -1;
  window.rbMenuFan = () => { // chamado quando a estante chega (app-2) e ao abrir o Menu
    const n = (window.rbMyBooks?.() || []).length; if (n === fanOf) return; fanOf = n;
    const books = fanBooks().slice(0, 3).reverse(); // a última carta é a da frente
    document.querySelectorAll('.mn-cartas, .mn-zoom').forEach(el => el.replaceChildren(...books.map(b => { const c = newCard(); setCover(c, b); return c; })));
  };

  // A primeira sinopse da lista que está em português (sem HTML); '' se nenhuma está.
  const ptSynopsis = list => list.map(x => String(x || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()).find(t => (t.match(/(?<!\p{L})(que|uma?|não|com|para|dos?|das?|seu|sua|é|em)(?!\p{L})/giu) || []).length > 3) || '';
  // Sinopse de qualquer livro (pop-ups das estantes, listas, busca): as mesmas fontes do sorteio, guardada por livro.
  const synCache = new Map();
  window.rbSynopsis = (b, known) => {
    const isbn = String(b.isbn13 || b.isbn || b.isbn10 || '').replace(/[^0-9X]/gi, ''), k = `${isbn}|${b.title}|${b.author || ''}`.toLowerCase();
    if (!synCache.has(k)) synCache.set(k, Promise.all([
      isbn ? tryBrasilAPI(isbn).catch(() => null) : null,
      fetch(`/api/gbooks?b=${encodeURIComponent([isbn, b.title, b.author || ''].map(x => String(x).replace(/\|/g, ' ')).join('|'))}`).then(r => r.json()).catch(() => null)
    ]).then(([cbl, gb]) => ptSynopsis([known, cbl?.synopsis, ...(gb?.books?.[0]?.text || '').split(' | ')])));
    return synCache.get(k);
  };
  // Põe a sinopse depois de `after` quando ela chega, presa em 4 linhas, com Ver mais só quando não cabe.
  // Etiqueta da editora ao lado do autor, nos pop-ups de livro. A editora é a da edição do ISBN (nosso catálogo, depois o Hardcover); sem saber, não aparece nada.
  const pubCache = new Map();
  const publisherOf = b => {
    if (b.publisher) return Promise.resolve(b.publisher);
    const isbn = String(b.isbn || b.isbn13 || (b.isbns || [])[0] || '').replace(/[^0-9X]/gi, ''), k = isbn || `${b.title}|${b.author || ''}`;
    if (!pubCache.has(k)) pubCache.set(k, fetch(`/api/catalogo?isbn=${isbn}&title=${encodeURIComponent(b.title || '')}&author=${encodeURIComponent(b.author || '')}`).then(r => r.ok ? r.json() : null)
      .then(async d => d?.publisher || (isbn && (await window.rbSearchHardcover(isbn))[0]?.publisher) || '').catch(() => { pubCache.delete(k); return ''; }));
    return pubCache.get(k);
  };
  const putPublisher = (hero, b) => publisherOf(b).then(name => {
    const au = hero.isConnected && hero.querySelector('.rbf-bk-au, h3 + p'); if (!name || !au || au.querySelector('.rb-pub')) return;
    const tag = document.createElement('span'); tag.className = 'rb-pub'; tag.translate = false; tag.textContent = name; au.append('\u2002', tag);
  });
  let synN = 0;
  window.rbSynMount = (after, b, known) => { putPublisher(after, b); return window.rbSynopsis(b, known).then(text => {
    if (!text || !after.isConnected) return;
    const p = document.createElement('p'), btn = document.createElement('button');
    p.className = 'rb-syn'; p.id = `rbSyn${++synN}`; p.textContent = text;
    btn.type = 'button'; btn.className = 'lucky-mais'; btn.setAttribute('aria-controls', p.id); btn.setAttribute('aria-expanded', 'false'); btn.textContent = 'Ver mais';
    after.after(p, btn); btn.hidden = p.scrollHeight <= p.clientHeight + 1;
  }); };
  // Ver mais / Ver menos de todas as sinopses (sorteio e pop-ups).
  document.addEventListener('click', e => {
    const btn = e.target.closest('.lucky-mais'), p = btn && document.getElementById(btn.getAttribute('aria-controls')); if (!p) return;
    const open = p.classList.toggle('is-aberta'); btn.textContent = open ? 'Ver menos' : 'Ver mais'; btn.setAttribute('aria-expanded', open);
  });

  // Busca dados do livro sorteado aceitando só fontes que descrevem o MESMO livro do catálogo
  async function fetchLuckyData(chosen) {
    // A sinopse do catálogo costuma vir em inglês: procura a brasileira por até 3,5 segundos; sem nenhuma em português, fica sem.
    const soon = p => Promise.race([p.catch(() => null), sleep(3500)]);
    const google = fetch(`/api/gbooks?b=${encodeURIComponent([chosen.isbn, chosen.title, chosen.author].map(x => x.replace(/\|/g, ' ')).join('|'))}`).then(r => r.json());
    const [img, cbl, gb] = await Promise.all([loadCorsImage(chosen.cover), soon(tryBrasilAPI(chosen.isbn)), soon(google)]);
    const alt = img ? null : await findCoverByTitleFallback(chosen.title, chosen.author);
    const text = ptSynopsis([cbl?.synopsis, ...(gb?.books?.[0]?.text || '').split(' | '), chosen.synopsis]);
    return {
      pages: chosen.pages || cbl?.pages || 0, genre: chosen.genre, synopsis: text,
      coverUrl: img ? chosen.cover : alt?.coverUrl || '', coverImg: img || alt?.coverImg || null, source: 'Hardcover'
    };
  }

  // As três cartas trocam de lugar, desaceleram e param; a do meio vira e mostra o livro sorteado.
  const SLOT = ['translate(-64%, 5%) rotate(-10deg) scale(.86)', 'translate(0%, 0%) rotate(0deg) scale(1)', 'translate(64%, 5%) rotate(10deg) scale(.86)'];
  async function spinLuckyCards(dataPromise) {
    const table = document.getElementById('luckyRollerSlot'), cap = document.getElementById('luckyRollerCaption'), bar = document.getElementById('luckyRollerBar');
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches, total = calm ? 0 : 2900, t0 = performance.now(), books = fanBooks();
    let result = null, failed = null, next = 3;
    dataPromise.then(r => { result = r; }, e => { failed = e || new Error('falha'); });
    table.innerHTML = '';
    const cards = [0, 1, 2].map(i => { const el = newCard(); table.append(el); setCover(el, books[i]); return { el, slot: i }; });
    const place = c => { c.el.style.transform = SLOT[c.slot]; c.el.style.zIndex = c.slot === 1 ? 3 : 2; }; cards.forEach(place);
    await sleep(calm ? 0 : 380);
    for (let p = 0; ;) {
      p = total ? Math.min(1, (performance.now() - t0) / total) : 1;
      if (failed) throw failed;
      bar.style.transform = `scaleX(${result ? p : Math.min(p, 0.92)})`;
      if (p >= 1 && result) break;
      cap.textContent = p < 0.35 ? 'Embaralhando a estante...' : p < 0.7 ? 'Pensando no que você gosta...' : 'Quase lá...';
      const ms = calm ? 200 : 210 + 330 * p * p;
      if (!calm) cards.forEach(c => {
        const from = SLOT[c.slot], behind = c.slot === 2; c.slot = (c.slot + 1) % 3; place(c);
        if (behind) { c.el.style.zIndex = 1; setTimeout(() => setCover(c.el, books[next++ % books.length]), ms / 2); } // passa por trás e volta com outra capa
        c.el.animate(behind ? [{ transform: from }, { transform: 'translate(0%, -9%) rotate(0deg) scale(.7)' }, { transform: SLOT[0] }] : [{ transform: from }, { transform: SLOT[c.slot] }], { duration: ms, easing: 'cubic-bezier(.45,.05,.4,1)' });
      });
      await sleep(ms);
    }
    cap.textContent = 'Seu próximo livro é...';
    const mid = cards.find(c => c.slot === 1).el, turn = mid.querySelector('.mn-capa'), face = { ...result.shown, coverUrl: result.coverImg?.src || result.coverUrl };
    if (calm) return setCover(mid, face), result;
    await sleep(260);
    const done = a => Promise.race([a.finished, sleep(700)]); // aba escondida não termina animação
    await done(turn.animate([{ transform: 'rotateY(0deg)' }, { transform: 'rotateY(90deg)' }], { duration: 240, easing: 'ease-in' }));
    setCover(mid, face);
    await done(turn.animate([{ transform: 'rotateY(-90deg)' }, { transform: 'rotateY(0deg)' }], { duration: 420, easing: 'cubic-bezier(.22,1,.36,1)' }));
    await sleep(350);
    return result;
  }

  async function drawRandomPortugueseBook() {
    if (luckyAnotherBtn.disabled) return; // já está sorteando
    const roller = document.getElementById('luckyRoller');
    luckyAnotherBtn.disabled = true;
    luckyStatusMsg.classList.add('hidden'); luckyResultCard.classList.add('hidden');
    roller.classList.remove('hidden', 'is-fim');

    try {
      let chosen;
      const data = await spinLuckyCards((async () => {
        chosen = await nextLucky();
        return { ...await fetchLuckyData(chosen), shown: chosen };
      })());
      const pair = extractIsbnPair('', chosen.isbn);
      currentLuckyBook = {
        title: chosen.title, author: chosen.author, pages: data.pages, genre: data.genre,
        isbn10: pair.isbn10, isbn13: pair.isbn13 || chosen.isbn, isbns: pair.list.length ? pair.list : [chosen.isbn].filter(Boolean),
        coverUrl: data.coverUrl, coverImg: data.coverImg, source: data.source
      };

      luckyIsbnBadge.textContent = currentLuckyBook.isbn13 ? `ISBN ${currentLuckyBook.isbn13}` : ''; luckyGenreBadge.textContent = data.genre || 'Literatura';
      luckyPagesBadge.textContent = data.pages ? `${data.pages} págs` : '';
      luckyBookTitle.textContent = chosen.title; luckyBookAuthor.textContent = `por ${chosen.author}`; luckyBookSynopsis.textContent = data.synopsis; luckyBookSynopsis.classList.remove('is-aberta');
      document.getElementById('luckyWhy').textContent = chosen.why;

      luckyResultCard.classList.remove('hidden', 'is-revealed'); void luckyResultCard.offsetWidth; luckyResultCard.classList.add('is-revealed');
      luckySynMore.textContent = 'Ver mais'; luckySynMore.setAttribute('aria-expanded', false); luckySynMore.hidden = luckyBookSynopsis.scrollHeight <= luckyBookSynopsis.clientHeight + 1; // só quando a sinopse não coube nas linhas
      roller.classList.add('is-fim'); // as cartas ficam, com o livro sorteado no meio
      paintLuckyWant();
      if (window.rbMe && !window.rbMyShelves?.() && window.rbShelvesCall) window.rbShelvesCall().then(paintLuckyWant, () => {}); // estantes ainda não carregadas: confere se o livro já está no Quero ler
    } catch (_) {
      roller.classList.add('hidden');
      luckyStatusMsg.textContent = 'Não foi possível consultar agora. Tente sortear novamente!'; luckyStatusMsg.classList.remove('hidden');
    } finally {
      luckyAnotherBtn.disabled = false;
    }
  }
  if (luckyAnotherBtn) luckyAnotherBtn.addEventListener('click', drawRandomPortugueseBook);
  if (luckyUseInStudioBtn) luckyUseInStudioBtn.addEventListener('click', () => { if (currentLuckyBook) openSingleSearchedBook(currentLuckyBook, luckyStatusMsg, 'story'); });

  // Livro sorteado -> lista Quero ler (o mesmo caminho do "Quero ler" da busca). Já na lista ou já nos seus livros: o botão só avisa.
  const luckyWantBtn = document.getElementById('luckyWantBtn');
  function luckyWantState(book) {
    const key = b => (window.rbBookKey ? window.rbBookKey(b) : `${b.title}::${b.author || ''}`.toLowerCase());
    const k = key(book), shelves = window.rbMyShelves?.() || [];
    const inShelf = f => shelves.some(s => f(s) && (s.books || []).some(b => key(b) === k));
    if (inShelf(s => s.kind === 'want')) return 'want';
    if ((window.rbMyBooks?.() || []).some(b => key(b) === k) || inShelf(s => s.owned)) return 'have';
    return '';
  }
  function paintLuckyWant() {
    if (!luckyWantBtn || !currentLuckyBook) return;
    const st = luckyWantState(currentLuckyBook);
    luckyWantBtn.textContent = st === 'want' ? '✓ Na sua lista Quero ler' : st === 'have' ? '✓ Já está nos seus livros' : '＋ Quero ler';
    luckyWantBtn.disabled = Boolean(st); luckyWantBtn.classList.toggle('is-saved', Boolean(st));
  }
  window.rbLuckyWantState = luckyWantState;
  if (luckyWantBtn) luckyWantBtn.addEventListener('click', async () => {
    const b = currentLuckyBook; if (!b || !window.rbSaveBook) return;
    luckyWantBtn.disabled = true; luckyWantBtn.textContent = 'Salvando...';
    await window.rbSaveBook({ title: b.title, author: b.author || '', isbn: b.isbn || (b.isbns || [])[0] || '', cover: String(b.coverUrl || '').startsWith('https://') ? b.coverUrl : '' }, 'want');
    if (b === currentLuckyBook) paintLuckyWant();
  });

  async function enrichBooksCascade(books, startPct, endPct, fileLabel, startTime, silent = false, onBatchDone = null) {
    if (!silent) { state.apiFoundCovers = 0; state.apiFoundGenres = 0; }
    const targets = books.filter(b => b.isbns.length > 0 || b.title); // todas as listas: Quero ler, Não lidos e Abandonados também ganham capa
    if (!targets.length) return;
    let done = 0; const totalBooks = targets.length, providers = [tryGoodreads, tryBrasilAPI, tryGoogleBooks, tryAppleBooks, tryOpenLibrary, tryAlicerce];
    // Seis livros por vez, cada vaga pega o próximo da lista: um livro demorado não segura os outros.
    const queue = targets.values(), catalog = await askCatalog(targets);
    await Promise.all(Array.from({ length: 6 }, async () => {
      for (const book of queue) {
        let bestGenre = book.explicitGenre || '', bestCover = book.coverImg || null, bestCoverUrl = book.coverUrl || '', coverSource = book.coverSource || '';
        let bestTitle = book.hasExplicitTitle ? book.title : '', bestAuthor = book.hasExplicitAuthor ? book.author : '';
        let bestPages = book.hasExplicitPages ? (book.pages || 0) : 0;
        // Primeiro o nosso catálogo, pelo ISBN: autor na grafia certa, capa, páginas e gênero. O título continua o da pessoa. Sem capa lá: Goodreads e as outras fontes, abaixo.
        const own = catalog.get(book);
        if (own) {
          if (own.author && own.author !== 'Autor Desconhecido' && !book.keepAuthor) book.author = bestAuthor = own.author;
          if (!bestTitle) bestTitle = own.title;
          if (!bestPages) bestPages = own.pages;
          if (own.genre && !book.ownGenre) book.explicitGenre = bestGenre = own.genre; // o gênero do nosso catálogo vale mais que o do arquivo
          const img = bestCover || !own.coverUrl ? null : await loadCorsImage(own.coverUrl);
          if (img) { bestCover = img; bestCoverUrl = own.coverUrl; coverSource = own.source; }
        }
        // Sem ISBN no CSV: acha a edição pelo nome e segue o caminho do ISBN (capa e páginas em todas as fontes).
        let byName = null;
        if (!book.isbns.length && book.title) {
          byName = await window.rbFindEdition(book.title, book.author).catch(() => null);
          const gr = bestCover ? null : await tryGoodreadsName(book.title, book.author);
          if (gr) { bestCover = gr.coverImg; bestCoverUrl = gr.coverUrl; coverSource = gr.source; }
          if (byName) { book.isbns = byName.isbns; book.isbn13 = book.isbn13 || byName.isbn13; book.isbn10 = book.isbn10 || byName.isbn10; if (!bestPages && byName.pages) bestPages = byName.pages; }
        }

        for (const isbn of book.isbns) {
          const cached = state.isbnMeta.get(isbn);
          if (cached) {
            if (!bestGenre && cached.genre) bestGenre = cached.genre;
            if (!bestCover && cached.coverImg) { bestCover = cached.coverImg; bestCoverUrl = cached.coverUrl || ''; coverSource = cached.coverSource || ''; }
            if (!bestTitle && cached.title) bestTitle = cached.title;
            if (!bestAuthor && cached.author) bestAuthor = cached.author;
            if (!bestPages && cached.pages) bestPages = cached.pages;
          }
        }
        const titleKey = book.title ? `${norm(book.title)}::${norm(book.author)}` : '';
        // Com ISBN, a capa é só a daquela edição: nada de capa achada pelo título (que pode ser de outra edição).
        if (!bestCover && titleKey && !book.isbns.length) {
          const cachedT = state.titleMeta.get(titleKey);
          if (cachedT) {
            if (!bestGenre && cachedT.genre) bestGenre = cachedT.genre;
            if (!bestCover && cachedT.coverImg) { bestCover = cachedT.coverImg; bestCoverUrl = cachedT.coverUrl || ''; coverSource = cachedT.coverSource || ''; }
          }
        }
        if (!bestCover && book.isbns.length > 0) {
          for (const fn of providers) {
            for (const isbn of book.isbns) {
              const res = await fn(isbn);
              if (res) {
                if (!bestGenre && res.genre) bestGenre = res.genre;
                if (!bestTitle && res.title) bestTitle = res.title;
                if (!bestAuthor && res.author) bestAuthor = res.author;
                if (!bestPages && res.pages) bestPages = res.pages;
                if (res.coverImg) { bestCover = res.coverImg; bestCoverUrl = res.coverUrl; coverSource = res.source; break; }
              }
            }
            if (bestCover) break;
          }
        }
        // Capa pode vir de qualquer jeito: sem nada pelo ISBN, busca pelo nome e autor. Páginas só pelo ISBN (não pega as do resultado pelo nome).
        if (!bestCover && (bestTitle || book.title)) {
          const fb = await findCoverByTitleFallback(bestTitle || book.title, bestAuthor || book.author);
          if (fb) { bestCover = fb.coverImg; bestCoverUrl = fb.coverUrl; coverSource = fb.coverSource; if (!bestGenre && fb.genre) bestGenre = fb.genre; }
        }
        if (!bestCover && byName?.coverUrl) { const img = await loadCorsImage(byName.coverUrl); if (img) { bestCover = img; bestCoverUrl = byName.coverUrl; coverSource = 'Hardcover'; } }
        // A capa pode ter vindo de uma fonte sem número de páginas: busca as páginas pelo ISBN (o que veio no CSV fica).
        if (!bestPages && !book.hasExplicitPages && book.isbns.length) bestPages = await window.rbFindPages(book.isbns);
        if (bestTitle && !book.hasExplicitTitle) book.title = bestTitle;
        if (bestAuthor && !book.hasExplicitAuthor) book.author = bestAuthor;
        if (bestPages && !book.hasExplicitPages) book.pages = bestPages;
        if (bestGenre && !book.explicitGenre) book.explicitGenre = bestGenre;
        if (book.readingState === 'reading' && book.pages > 0) {
          if (book.progressPct != null) book.currentPage = Math.round(book.pages * book.progressPct / 100);
          book.currentPage = Math.min(book.currentPage, book.pages);
        }
        if (bestCover) { book.coverImg = bestCover; book.coverUrl = bestCoverUrl; book.coverSource = coverSource; }

        if (!silent) { if (bestCover) state.apiFoundCovers++; if (bestGenre) state.apiFoundGenres++; }
        const metaObj = { genre: bestGenre, coverImg: bestCover, coverUrl: bestCoverUrl, coverSource, title: bestTitle, author: bestAuthor, pages: bestPages };
        book.isbns.forEach(isbn => state.isbnMeta.set(isbn, metaObj));
        if (titleKey) state.titleMeta.set(titleKey, metaObj);

        done++;
        if (!silent) {
          const elapsed = (performance.now() - startTime) / 1000;
          updateLoader(startPct + ((done / Math.max(totalBooks, 1)) * (endPct - startPct)), `Buscando capas e gêneros por ISBN (${done}/${totalBooks})...`, ((totalBooks - done) / Math.max(done / elapsed, 0.8)) + 0.3, fileLabel);
        }
        if (onBatchDone && (done % 3 === 0 || done === totalBooks)) onBatchDone();
      }
    }));
  }

  // ---------- Conferência da importação: quantos livros entraram, quais foram lidos e de que ano ----------
  const IMPORT_STATUS = [['read', 'Lido', 'Lidos'], ['currently-reading', 'Lendo', 'Lendo'], ['to-read', 'Quero ler', 'Quero ler'], ['owned', 'Não lido', 'Não lidos'], ['dnf', 'Abandonado', 'Abandonados']];
  function setImportStatus(b, status) {
    b.status = status; b.readingState = status === 'currently-reading' ? 'reading' : 'finished';
    if (!b.yearFromStart) return;
    b.dateFormatted = status === 'read' ? b.startDateFormatted : ''; // mesma regra de parseRowsToBooks
    b.days = b.dateFormatted ? computeDaysBetweenDates(b.startDateFormatted, b.dateFormatted) : 0;
  }
  // Devolve { year } para seguir (year vazio quando não há escolha de ano), ou null se a pessoa cancelou.
  function reviewImport(list, { skipped, toProfile, occasion }) {
    return new Promise(resolve => {
      let result = null, show = list.some(b => b.status === 'read') ? 'read' : IMPORT_STATUS.find(([k]) => list.some(b => b.status === k))[0], year = state.selectedYear === 'all' ? null : state.selectedYear; // lista nova começa no ano mais recente
      const cutN = list.filter(b => b.reviewCut).length;
      const n = (v, one, many) => `<b>${v.toLocaleString('pt-BR')}</b> ${v === 1 ? one : many}`;
      const posts = list.flatMap(b => b.posts), kinds = [[list.filter(b => b.review).length, 'resenha', 'resenhas'], [posts.filter(p => p.kind === 'talk').length, 'comentário de leitura', 'comentários de leitura'], [posts.filter(p => p.kind === 'citation').length, 'citação', 'citações']].filter(([v]) => v).map(([v, one, many]) => `<b>${v.toLocaleString('pt-BR')} ${v === 1 ? one : many}</b>`); // número e nome juntos: o tradutor lê cada pedaço
      const bring = kinds.join(', ');
      window.rbOpenDialog('Confira sua lista', `<form class="rbc">
        <div class="rbp-dlg-head"><h3>Confira sua lista</h3><button type="button" class="rbp-x" data-close aria-label="Fechar"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
        <p class="rbc-sum">Encontramos ${n(list.length, 'livro', 'livros')} no arquivo. Se algum estiver na situação errada, corrija aqui.${skipped ? ` ${n(skipped, 'linha sem título ficou', 'linhas sem título ficaram')} de fora.` : ''}</p>
        <div class="rbc-tabs" role="group" aria-label="Situação dos livros"></div>
        <div class="rbc-notes" aria-live="polite"></div>
        <ul class="rbc-list"></ul>
        ${window.rbMe && bring ? `<label class="rbc-rev"><input type="checkbox" name="reviews" checked><span>Trazer e publicar como posts, ${list[0].fromSkoob ? 'com a data original de cada um' : 'com a data de quando você leu'}: ${bring}.${cutN ? ` ${n(cutN, 'passa', 'passam')} de ${REVIEW_MAX.toLocaleString('pt-BR')} caracteres e ${cutN === 1 ? 'será cortada' : 'serão cortadas'} no fim.` : ''}</span></label>` : ''}
        <label class="rbc-year" hidden><span>Ano das artes</span><select class="clean-select"></select></label>
        <div class="actions"><button type="button" class="gf-apk-pill" data-close>Cancelar</button><button type="submit" class="gf-pill">${toProfile ? 'Importar' : 'Montar minhas artes'}</button></div></form>`, d => {
        const $ = q => d.querySelector(q), ul = $('.rbc-list'), sel = $('.rbc-year select');
        const draw = () => {
          const of = st => list.filter(b => b.status === st), read = of('read'), undated = read.filter(b => !b.year).length, guessed = read.filter(b => b.yearFromStart).length;
          $('.rbc-tabs').innerHTML = IMPORT_STATUS.map(([k, one, many]) => `<button type="button" data-st="${k}" aria-pressed="${k === show}"><b>${of(k).length.toLocaleString('pt-BR')}</b>${of(k).length === 1 ? one : many}</button>`).join('');
          ul.innerHTML = of(show).map(b => `<li><span><b>${escapeHtml(b.title)}</b><small>${escapeHtml([b.hasExplicitAuthor ? b.author : '', b.year || 'sem data'].filter(Boolean).join(' • '))}</small></span>
            <select class="clean-select" data-i="${list.indexOf(b)}" aria-label="Situação de ${escapeHtml(b.title)}">${IMPORT_STATUS.map(([k, one]) => `<option value="${k}"${k === b.status ? ' selected' : ''}>${one}</option>`).join('')}</select></li>`).join('') || '<li class="rbc-empty">Nenhum livro aqui.</li>';
          const notes = [];
          if (!read.length) notes.push(`Nenhum livro está como lido${toProfile ? '.' : ', e as artes do ano e do mês usam só os lidos.'}${of('to-read').length || of('owned').length ? ' <button type="button" data-all>Marcar os não lidos como lidos</button>' : ''}`);
          if (guessed) notes.push(`${n(guessed, 'livro lido não tem', 'livros lidos não têm')} data de término. Usamos a data de início para saber o ano.`);
          if (undated) notes.push(`${n(undated, 'livro lido está sem data', 'livros lidos estão sem data')}${toProfile ? '.' : ' e só aparece' + (undated === 1 ? '' : 'm') + ' em “Todos os anos”.'}`);
          $('.rbc-notes').innerHTML = notes.map(t => `<p>${t}</p>`).join('');
          const years = [...new Set(read.map(b => b.year).filter(Boolean))].sort((a, b) => b - a), pickYear = !toProfile && ['annual', 'monthly'].includes(occasion) && years.length > 0;
          if (year !== 'all' && !years.includes(year)) year = years[0];
          if (pickYear) sel.innerHTML = years.map(y => `<option value="${y}">${y} (${read.filter(b => b.year === y).length})</option>`).join('') + (occasion === 'annual' ? `<option value="all">Todos os anos (${read.length})</option>` : '');
          if (pickYear) { sel.value = String(year); if (!sel.value) { year = years[0]; sel.value = String(year); } }
          $('.rbc-year').hidden = !pickYear;
          $('[type="submit"]').disabled = !toProfile && !read.length && !of('currently-reading').length;
        };
        d.addEventListener('click', e => {
          const tab = e.target.closest('[data-st]');
          if (tab) { show = tab.dataset.st; draw(); ul.scrollTop = 0; $(`[data-st="${show}"]`).focus(); }
          if (e.target.closest('[data-all]')) { list.forEach(b => (b.status === 'to-read' || b.status === 'owned') && setImportStatus(b, 'read')); show = 'read'; draw(); $('[data-st="read"]').focus(); }
        });
        ul.addEventListener('change', e => {
          const at = [...ul.querySelectorAll('select')].indexOf(e.target), top = ul.scrollTop;
          setImportStatus(list[e.target.dataset.i], e.target.value); draw(); ul.scrollTop = top;
          const rest = ul.querySelectorAll('select'); (rest[Math.min(at, rest.length - 1)] || $(`[data-st="${show}"]`)).focus({ preventScroll: true });
        });
        sel.addEventListener('change', () => { year = sel.value === 'all' ? 'all' : Number(sel.value); });
        $('form').addEventListener('submit', e => { e.preventDefault(); result = { year: $('.rbc-year').hidden ? '' : year, reviews: Boolean($('[name="reviews"]')?.checked) }; d.close(); });
        d.addEventListener('close', () => resolve(result));
        draw();
      });
    });
  }

  async function processRawTextWithProgress(rawText, fileLabel, startTime = performance.now(), startPct = 10) {
    const want = wantedTemplate; wantedTemplate = null;
    const toProfile = importToProfile; importToProfile = false;
    const keepTarget = () => { wantedTemplate = want; importToProfile = toProfile; }; // a próxima tentativa segue para o mesmo lugar
    const fail = (title, help) => { keepTarget(); showImportError(title, help); };
    showBusyModal(toProfile ? 'Importando sua estante...' : 'Gerando seu layout...', 'Analisando os livros e buscando capas...', startPct);
    try {
      errorBox.classList.add('hidden'); apiStatusLine.classList.add('hidden');
      updateLoader(startPct, 'Analisando colunas do CSV...', 1.2, fileLabel); await sleep(60);
      const { headers, rows, openQuoteLine } = parseRawCSV(rawText);
      if (openQuoteLine && !/^\s*</.test(rawText)) { fail(`Há uma aspa (") sobrando perto da linha ${openQuoteLine}.`, 'Ela faria os livros seguintes sumirem da lista. Apague essa aspa e envie de novo.'); return; }
      if (!headers.length || !rows.length) {
        const text = rawText.replace(/^\uFEFF/, '').trim();
        if (!text) fail('Este arquivo está vazio.', 'Exporte sua lista de novo e envie o arquivo novo.');
        else fail('Este arquivo só tem uma linha.', 'A lista precisa dos nomes das colunas na primeira linha e de um livro em cada linha abaixo.');
        return;
      }
      if (/^\s*<(!doctype|html|\?xml)/i.test(rawText)) { fail('Este arquivo é uma página da internet, não um CSV.', 'Isso acontece quando o site salva a página em vez da lista. Baixe o arquivo de novo pelo botão de exportar.'); return; }
      state.rawHeaders = headers; state.rawRows = rows; state.colMap = autoMapColumns(headers);
      updateLoader(38, `Lendo ${rows.length} registros da sua estante...`, 1.0, fileLabel);
      const parsed = parseRowsToBooks(rows);
      if (!parsed.length) {
        const cm = state.colMap, cols = headers.filter(Boolean).slice(0, 6).map(h => escapeHtml(h.length > 24 ? h.slice(0, 24) + '…' : h)).join(', ');
        if ([cm.title, cm.bookId, cm.isbn, cm.isbn13].every(i => i < 0)) fail('Não achamos a coluna com o nome dos livros.', `A primeira linha do seu arquivo tem: ${cols}. Dê o nome “Título” à coluna dos livros e envie de novo.`);
        else fail('As colunas estão certas, mas não há nenhum livro preenchido.', 'Preencha o título de pelo menos um livro e envie de novo.');
        return;
      }

      hideBusyModal();
      const review = await reviewImport(parsed, { skipped: rows.length - parsed.length, toProfile, occasion: want?.occasion || 'annual' });
      if (!review) { keepTarget(); loadingPanel.classList.add('hidden'); return; }
      // Pelo Perfil a pessoa já confirmou ao clicar em importar; o CSV aberto no Estúdio também substitui a estante da conta.
      if (!toProfile && window.rbConfirmImport && !(await window.rbConfirmImport())) { keepTarget(); loadingPanel.classList.add('hidden'); return; }
      showBusyModal(toProfile ? 'Importando sua estante...' : 'Gerando seu layout...', 'Buscando capas...', 40);
      state.singleOnlyMode = false; state.singleFormat = want?.format || 'story';
      await window.rbKeepAuthors?.(parsed);
      state.booksAll = parsed; window.rbShelfFromCsv = true;
      window.rbSyncNow?.(true); // já salva na conta: buscar as capas demora, e a pessoa pode fechar o app antes do fim
      await enrichBooksCascade(parsed, 40, 84, fileLabel, startTime, false);
      window.rbImportExtras && window.rbImportExtras(parsed, review.reviews); // não lidos vão para Meus livros e abandonados para Abandonados
      if (toProfile) {
        state.stats = null; applyBookEdits(); refreshStudioProjectUI(); // Estúdio fica vazio até a pessoa criar um modelo
        window.rbSyncLibrary && window.rbSyncLibrary();
        closeStudioUploadModal(false);
        switchAppView('about');
        updateLoader(100, 'Pronto!', 0, fileLabel); loadingPanel.classList.add('hidden');
        setTimeout(() => window.rbAskCurrentPages && window.rbAskCurrentPages(), 700);
        return;
      }
      state.occasion = want?.occasion || 'annual'; state.activeIndex = want?.index || 0; state.templatePicked = Boolean(want);
      if (['annual', 'monthly'].includes(state.occasion) && !parsed.some(b => b.status === 'read')) { state.occasion = 'single'; state.activeIndex = 0; } // só leituras em andamento: a arte do ano sairia em branco
      if (review.year && review.year !== 'all') state.selectedYear = review.year;

      refreshContextSelectors();
      if (review.year === 'all') { state.selectedYear = 'all'; yearSelect.value = 'all'; updateOccasionVisibility(); }
      updateLoader(88, 'Montando seus modelos...', 0.3, fileLabel);
      computeStatsDataOnly(); buildThumbnailsStrip(); updateSummarySentence(); renderGenreEditorUI(); syncSingleStarsUI(); syncSingleEditInputs();
      window.rbSyncLibrary && window.rbSyncLibrary();

      closeStudioUploadModal(false);
      switchAppView('studio');
      renderAllThumbnails(); renderMainStory(); requestAnimationFrame(introCovers);
      updateLoader(100, 'Pronto!', 0, fileLabel); loadingPanel.classList.add('hidden');
      if (state.apiFoundCovers > 0 || state.apiFoundGenres > 0) { apiStatusLine.textContent = `Encontramos ${[[state.apiFoundCovers, 'capa', 'capas'], [state.apiFoundGenres, 'gênero', 'gêneros']].filter(([n]) => n).map(([n, um, mais]) => `${n} ${n === 1 ? um : mais}`).join(' e ')} ✓`; apiStatusLine.classList.remove('hidden'); }
      setTimeout(() => window.rbAskCurrentPages && window.rbAskCurrentPages(), 700);
    } catch (err) {
      console.error(err); fail('Algo deu errado ao montar sua estante.', `Seu arquivo não foi alterado. Tente enviar de novo.${err?.message ? ` Detalhe: ${escapeHtml(err.message)}` : ''}`);
    } finally {
      hideBusyModal();
    }
  }

  function getBookMetaField(b, field, fallback) {
    if (b[field]) return b[field];
    for (const isbn of b.isbns) { const meta = state.isbnMeta.get(isbn); if (meta && meta[field]) return meta[field]; }
    if (b.title) { const tk = `${norm(b.title)}::${norm(b.author)}`, metaT = state.titleMeta.get(tk); if (metaT && metaT[field]) return metaT[field]; }
    return fallback;
  }
  function getBookGenre(b) { return b.explicitGenre || getBookMetaField(b, 'genre', b.fallbackGenre || inferFallbackGenre(b.title, b.bookshelves)); }
  const BOOK_PALETTES = [['#2B1D42', '#130E24', '#FBBF24'], ['#133A3A', '#0A1F24', '#67E8F9'], ['#3B1D36', '#190C18', '#F472B6'], ['#1E2B4D', '#0D1426', '#93C5FD']];

  // Arte de um livro só: sem gênero conhecido, o espaço dele mostra o ano da leitura.
  const genreTag = b => b.genreResolved || String(b.year || 'Minha estante');
  const genreLabel = b => b.genreResolved ? 'Gênero' : b.year ? 'Ano' : 'Estante';
  // Autor que conta como pessoa, ou ''. Vale para toda conta de autor do site: "Vários autores" e "Autor desconhecido" aparecem no livro, mas ficam de fora. A mesma lista está em functions/_catalogo.js.
  const NOBODY = /^(|na|varios|varias|(varios|varias|diversos|diversas)autor[ea]s|(autora?)?desconhecid[oa]|anonim[oa]|various|variousauthors|unknown|unknownauthor)$/;
  window.rbAuthorOf = b => NOBODY.test(String(b.author || '').toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '')) ? '' : b.author;
  // Fatos que dá para afirmar no período: { label, value }, ou null quando há empate ou falta o dado.
  // Livros com páginas e duração, do mais rápido ao mais demorado.
  const timedBooks = s => s.readBooks.map(b => ({ b, days: getSingleReadingMetrics(b).days })).filter(x => x.b.pages && x.days > 0).sort((x, z) => x.days - z.days || z.b.pages - x.b.pages);
  const repeats = list => Boolean(list.length && list[0].count > 1); // ranking só faz sentido quando alguém se repete
  // Com empate na nota e sem Top 3 escolhido, ninguém é "o" favorito.
  const favLabel = s => { const [a, b] = s.topBooks; return !a?.rating ? 'Em destaque' : a.top || !b || a.rating > b.rating ? 'Meu favorito' : 'Um dos meus favoritos'; };
  const daysTag = b => { const d = getSingleReadingMetrics(b).days; return d ? `${d} ${d === 1 ? 'dia' : 'dias'}` : b.pages ? `${b.pages.toLocaleString('pt-BR')} págs` : ''; };
  const NUM_FACTS = ['best', 'streak', 'fast', 'avg', 'month']; // somem quando a pessoa oculta os números
  function buildFacts(s) {
    const top = list => { const l = [...list].sort((a, b) => b.count - a.count); return l.length && l[0].count > (l[1] ? l[1].count : 0) && (l[0].count > 1 || s.totalBooks === 1) ? l[0] : null; };
    const fact = (ok, label, value) => ok ? { label, value: String(value) } : null;
    const author = top(s.topAuthors), genre = top(s.topGenres), nA = s.topAuthors.length, nG = s.topGenres.length;
    // Dia da semana, melhor dia e sequência saem do registro diário do app: o dia em que um livro terminou não diz quando a pessoa lê.
    const prefix = s.occasion === 'monthly' ? isoDay(Number(s.selectedYear), Number(s.selectedMonth), 1).slice(0, 7) : s.selectedYear, habit = s.log ? oursHabitOf(s.log, prefix) : null, week = Array(7).fill(0);
    Object.entries(s.log?.dayPages || {}).forEach(([d, n]) => { if (d.startsWith(`${prefix}-`) && n > 0) week[new Date(`${d}T12:00`).getDay()] += n; });
    const day = top(week.map((count, i) => ({ name: WEEKDAYS_PT[i].split('-')[0], count }))), month = top(s.monthBookCounts.map((count, i) => ({ name: MONTHS_PT[i], count })));
    const dated = s.readBooks.map(b => ({ title: b.title, d: String(b.dateFormatted || '').split('/').reverse().join('') })).filter(b => b.d.length === 8).sort((a, b) => a.d.localeCompare(b.d));
    const [fast, next] = timedBooks(s), books = n => `${n}\u00a0${n === 1 ? 'livro' : 'livros'}`, num = n => n.toLocaleString('pt-BR');
    return {
      author: fact(author && s.totalBooks > 1, 'Autor mais lido', author?.name), genre: fact(genre && s.totalBooks > 1, 'Gênero mais lido', genre?.name),
      day: fact(day, 'Dia que mais leio', day?.name), month: fact(month && s.occasion !== 'monthly', 'Melhor mês', month && `${month.name}, ${books(month.count)}`),
      best: fact(habit?.best, 'Melhor dia', habit?.best && `${num(habit.best.pages)} págs em\u00a0${habit.best.day}/${habit.best.month + 1}`), streak: fact(habit?.streak, 'Maior sequência', `${habit?.streak} dias seguidos`),
      fast: fact(next, 'Mais rápido', fast && `${fast.b.title}, ${fast.days}\u00a0${fast.days === 1 ? 'dia' : 'dias'}`),
      longest: fact(s.longestBook?.pages && s.totalBooks > 1 && s.longestBook.pages > (s.shortestBook?.pages || 0), 'Maior livro', s.longestBook?.title),
      authors: nA > 1 ? fact(true, 'Autores lidos', nA) : fact(nA, 'Autor', s.topAuthors[0]?.name),
      genres: nG ? { label: nG === 1 ? 'Gênero' : repeats(s.topGenres) ? 'Gêneros mais lidos' : 'Gêneros', list: s.topGenres.slice(0, 3).map(g => g.name), value: s.topGenres.slice(0, 3).map(g => g.name).join(', ') } : null,
      rating: fact(s.avgRating, 'Nota média', `${s.avgRating.toFixed(1).replace('.', ',')} ★`),
      avg: fact(s.avgPages && s.totalBooks > 1, 'Média p/ livro', `${s.avgPages.toLocaleString('pt-BR')} págs`),
      first: fact(dated.length > 1, 'Primeira leitura', dated[0]?.title), last: fact(dated.length > 1, 'Última leitura', dated[dated.length - 1]?.title),
      books: fact(true, s.totalBooks === 1 ? 'Livro lido' : 'Livros lidos', s.totalBooks), period: fact(true, 'Período', s.heroStamp === 'BOOK' ? 'Todas as leituras' : s.periodShort.replace('RetroBook ', ''))
    };
  }
  // Escolhe, na ordem pedida, o primeiro fato que existe e ainda não apareceu nesta arte; depois tenta os de reserva. `used` = os que a arte já mostra.
  function factPicker(s, ...used) {
    const seen = new Set(used), spare = ['best', 'fast', 'streak', 'month', 'rating', 'longest', 'avg', 'last', 'first', 'authors', 'period'];
    const vague = id => id === 'authors' && s.topAuthors.length > 1; // "3 autores lidos" só quando não há nada melhor
    const only = (...order) => { const id = order.find(k => s.facts[k] && !seen.has(k)); if (!id) return null; seen.add(id); return { id, ...s.facts[id] }; };
    const pick = (...order) => only(...order.filter(k => !vague(k)), ...spare) || { id: '', label: '', value: '' };
    pick.only = only; // sem reserva: devolve null quando nenhum dos pedidos existe
    return pick;
  }

  function buildStatsObject(booksAll, occasion, selectedYear, selectedMonth, selectedBookKey, readerName = '', hasAnyDate = true) {
    let readBooks = booksAll.filter(b => b.status === 'read'), readingNow = booksAll.filter(b => b.status === 'currently-reading'), dnfBooks = booksAll.filter(b => b.status === 'dnf');
    if (occasion !== 'single' && hasAnyDate && selectedYear !== 'all') {
      readBooks = readBooks.filter(b => b.year === Number(selectedYear)); readingNow = readingNow.filter(b => b.year === Number(selectedYear)); dnfBooks = dnfBooks.filter(b => b.year === Number(selectedYear));
      if (occasion === 'monthly') { readBooks = readBooks.filter(b => b.month === Number(selectedMonth)); readingNow = readingNow.filter(b => b.month === Number(selectedMonth)); }
    }
    const totalBooks = readBooks.length, totalPages = readBooks.reduce((acc, b) => acc + b.pages, 0), withPages = readBooks.filter(b => b.pages > 0).length, avgPages = withPages ? Math.round(totalPages / withPages) : 0; // livro sem páginas não derruba a média
    const rated = readBooks.filter(b => b.rating > 0), avgRating = rated.length ? rated.reduce((a, b) => a + b.rating, 0) / rated.length : 0;
    const authorAcc = {}; readBooks.forEach(b => { if (!window.rbAuthorOf(b)) return; if (!authorAcc[b.author]) authorAcc[b.author] = { name: b.author, count: 0, pages: 0 }; authorAcc[b.author].count++; authorAcc[b.author].pages += b.pages; });
    const topAuthors = Object.values(authorAcc).sort((a, b) => b.count - a.count || b.pages - a.pages);
    const genreAcc = {}; readBooks.forEach(b => { const g = getBookGenre(b); if (!g) return; if (!genreAcc[g]) genreAcc[g] = { name: g, count: 0, pages: 0 }; genreAcc[g].count++; genreAcc[g].pages += b.pages; });
    const topGenres = Object.values(genreAcc).sort((a, b) => b.count - a.count || b.pages - a.pages);
    const weekdayCounts = [0, 0, 0, 0, 0, 0, 0], monthBookCounts = Array(12).fill(0);
    readBooks.forEach(b => { if (b.dayOfWeek !== null) weekdayCounts[b.dayOfWeek]++; if (b.year !== null) monthBookCounts[b.month]++; });
    let bestWeekdayIdx = 0; weekdayCounts.forEach((v, i) => { if (v > weekdayCounts[bestWeekdayIdx]) bestWeekdayIdx = i; });
    let bestMonthIdx = 0; monthBookCounts.forEach((v, i) => { if (v > monthBookCounts[bestMonthIdx]) bestMonthIdx = i; });
    const enrichedBooks = readBooks.map((b, i) => ({ ...b, palette: BOOK_PALETTES[i % BOOK_PALETTES.length], genreResolved: getBookGenre(b), coverImg: b.artCover ? b.artCover.img : getBookMetaField(b, 'coverImg', null), coverUrl: getBookMetaField(b, 'coverUrl', ''), coverSource: getBookMetaField(b, 'coverSource', '') }));

    const qRanges = [[0,1,2],[3,4,5],[6,7,8],[9,10,11]], qLabels = ['JAN A MAR', 'ABR A JUN', 'JUL A SET', 'OUT A DEZ'];
    const quarters = qRanges.map((ms, qi) => {
      const qb = enrichedBooks.filter(b => b.year !== null && ms.includes(b.month)), qp = qb.reduce((a, b) => a + b.pages, 0);
      return { q: qLabels[qi], count: qb.length, pages: qp, info: `${qb.length} ${qb.length === 1 ? 'livro' : 'livros'}${qp || !qb.length ? ` • ${qp.toLocaleString('pt-BR')} págs` : ''}` };
    });

    const topBooks = [...enrichedBooks].sort((a, b) => ((a.top || 9) - (b.top || 9)) || (b.rating - a.rating) || (b.pages - a.pages));
    const longestBook = [...enrichedBooks].sort((a, b) => b.pages - a.pages)[0] || null;
    const shortestBook = [...enrichedBooks].filter(b => b.pages > 0).sort((a, b) => a.pages - b.pages)[0] || null;
    const favoriteBook = topBooks[0] || null;
    const allFinished = booksAll.filter(b => b.status === 'read' || b.status === 'currently-reading');
    let rawSingle = allFinished.find(b => b.key === selectedBookKey) || allFinished[0] || booksAll[0] || null;
    const singleBook = rawSingle ? { ...rawSingle, palette: BOOK_PALETTES[0], genreResolved: getBookGenre(rawSingle), coverImg: rawSingle.artCover ? rawSingle.artCover.img : getBookMetaField(rawSingle, 'coverImg', null), coverUrl: getBookMetaField(rawSingle, 'coverUrl', ''), coverSource: getBookMetaField(rawSingle, 'coverSource', '') } : null;

    if (occasion === 'single' && singleBook) {
      const sp = getSpecialBookForBook(singleBook);
      if (sp) { preloadSpecialArt(sp, false); preloadSpecialArt(sp, true); }
    }

    let periodTitle = 'Minha Jornada em Livros', periodShort = 'RetroBook', heroStamp = 'BOOK';
    if (occasion === 'single' && singleBook) {
      const rm = getSingleReadingMetrics(singleBook);
      periodTitle = singleBook.title;
      periodShort = rm.isReading ? `Lendo • ${rm.pct}% (${rm.progressText})` : (singleBook.dateFormatted ? `Concluído em ${singleBook.dateFormatted}` : 'Livro Concluído');
      heroStamp = rm.isReading ? `${rm.pct}%` : (singleBook.year ? String(singleBook.year) : 'LIDO');
    } else if (hasAnyDate && selectedYear !== 'all') {
      periodTitle = occasion === 'annual' ? `Meu ${selectedYear} em Livros` : `${MONTHS_PT[selectedMonth]} de ${selectedYear}`;
      periodShort = occasion === 'annual' ? `RetroBook ${selectedYear}` : `${MONTHS_PT[selectedMonth]} • ${selectedYear}`;
      heroStamp = occasion === 'annual' ? String(selectedYear) : MONTHS_SHORT[selectedMonth].toUpperCase();
    }

    const stats = {
      occasion, readBooks: enrichedBooks, totalBooks, totalPages, avgPages, avgRating,
      readingNowCount: readingNow.length, readingNowBook: readingNow[0] || null, dnfCount: dnfBooks.length,
      topAuthors, topGenres, weekdayCounts, bestWeekday: weekdayCounts.some(v => v > 0) ? WEEKDAYS_PT[bestWeekdayIdx] : '—',
      monthBookCounts, bestMonth: MONTHS_PT[bestMonthIdx], bestMonthCount: monthBookCounts[bestMonthIdx],
      quarters, topBooks, favoriteBook, longestBook, shortestBook, singleBook, periodTitle, periodShort, heroStamp,
      selectedYear, selectedMonth, readerName: readerName.trim()
    };
    stats.facts = buildFacts(stats);
    return stats;
  }
  // Correções de páginas que a pessoa salvou no perfil (window.rbBookEdits) valem para todas as contas, inclusive a retrospectiva.
  function applyBookEdits() {
    const ed = window.rbBookEdits, keyOf = window.rbBookKey;
    if (!ed || !ed.size || !keyOf) return;
    for (const b of state.booksAll || []) {
      const e = ed.get(keyOf(b));
      if (!e) continue;
      if (e.pages) b.pages = e.pages;
      // Capa trocada pela pessoa (guarda a original para poder voltar).
      if (e.cover) { if (b.origCover === undefined) b.origCover = b.coverUrl || ''; b.coverUrl = e.cover; }
      else if (e.cover === '' && b.origCover !== undefined) { b.coverUrl = b.origCover; delete b.origCover; }
      if (e.currentPage !== null && e.currentPage !== undefined && !b.hasCsvProgress) b.currentPage = e.currentPage; // progresso do CSV é o mais novo
    }
  }
  window.rbRefreshStats = () => { applyBookEdits(); if (state.stats) computeStatsAndRender(); };
  // Com login, o story vai assinado com o seu @ e a sua foto (o campo "Assinar Story como" some).
  function applyMemberSignature() {
    const me = window.rbMe; state.signOn = Boolean(me);
    if (!me) return;
    state.readerName = '@' + me.handle; state.signInitial = (me.name || me.handle || '?').trim()[0].toUpperCase();
    if (me.avatar && state.signAvatarUrl !== me.avatar) {
      state.signAvatarUrl = me.avatar; state.signAvatar = null;
      loadCorsImage(me.avatar).then(img => { if (img && state.signAvatarUrl === me.avatar) { state.signAvatar = img; if (state.stats) { renderAllThumbnails(); renderMainStory(); } } });
    }
  }
  function drawSignAvatar(c, x, cy, size, img = state.signAvatar, initial = state.signInitial) {
    c.save(); c.beginPath(); c.arc(x + size / 2, cy, size / 2, 0, Math.PI * 2); c.closePath();
    if (img) {
      c.clip(); const k = Math.max(size / img.naturalWidth, size / img.naturalHeight), w = img.naturalWidth * k, h = img.naturalHeight * k;
      c.drawImage(img, x + (size - w) / 2, cy - h / 2, w, h);
    } else {
      c.fillStyle = '#B4552F'; c.fill(); c.fillStyle = '#FFFFFF'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.font = `700 ${Math.round(size * 0.46)}px "Plus Jakarta Sans", sans-serif`; c.fillText(initial || '?', x + size / 2, cy + 1);
    }
    c.restore();
  }
  const signW = (on, size) => (on && state.signOn ? size + Math.round(size * 0.3) : 0); // espaço da foto antes do @
  // Assinatura no rodapé, alinhada à esquerda: foto + texto.
  function drawSignFooter(c, text, x, y, size, useClean = true) { text = globalThis.rbT ? rbT(text) : text;
    const w = signW(true, size);
    if (w && state.readerName) { drawSignAvatar(c, x, y - Math.round(size * 0.26), size); x += w; }
    if (useClean) drawCleanText(c, text, x, y); else c.fillText(text, x, y);
  }
  // O que as artes do mês e do ano usam além dos livros do período: o registro diário, o mês anterior e o livro em andamento.
  function addRhythm(s) {
    const { occasion, selectedYear, selectedMonth } = state;
    if (!s || !['annual', 'monthly'].includes(occasion) || selectedYear === 'all') return;
    const year = Number(selectedYear), month = Number(selectedMonth), all = state.history?.of === state.booksAll ? state.history.all : state.booksAll;
    s.log = window.rbReadingLog?.() || {};
    if (occasion === 'annual') { s.habit = oursHabitOf(s.log, year); s.facts = buildFacts(s); return; }
    s.versus = versusLastMonth(all, year, month);
    const now = new Date(), ago = (now.getFullYear() - year) * 12 + now.getMonth() - month; // a página atual é a de hoje: só vale para este mês e o anterior
    s.stillReading = ago === 0 || ago === 1 ? all.filter(b => b.status === 'currently-reading' && (!b.year || b.year * 12 + b.month <= year * 12 + month)).sort((a, b) => b.currentPage - a.currentPage)[0] || null : null;
    s.facts = buildFacts(s);
  }
  function computeStatsDataOnly() {
    applyMemberSignature();
    applyBookEdits();
    if (oursYear() !== oursEdition()) state.oursFormat = 'story';
    state.stats =buildStatsObject(state.booksAll, state.occasion === 'ours' ? 'annual' : state.occasion, // a nossa usa os dados do ano
      state.occasion === 'ours' ? oursYear() : state.selectedYear, state.selectedMonth, state.selectedBookKey, state.readerName, state.hasAnyDate);
    if (state.stats && state.occasion === 'ours') { state.stats.saga = oursSagaOf(state.booksAll, oursYear()); state.stats.habit = oursHabitOf(window.rbReadingLog?.() || {}, oursYear()); }
    addRhythm(state.stats);
    refreshStudioProjectUI();
  }
  function computeStatsAndRender() {
    computeStatsDataOnly();
    const curSpecId = state.occasion === 'single' ? (getSpecialBookForBook(state.stats?.singleBook)?.id || null) : null;
    if ((state.occasion === 'single' && curSpecId !== state.activeSpecialKey) || (suggestsTemplate() && state.suggestedFor !== state.stats.totalBooks)) buildThumbnailsStrip();
    updateSummarySentence(); renderGenreEditorUI(); syncSingleStarsUI(); syncSingleEditInputs(); renderAllThumbnails(); renderMainStory();
  }
  function updateSummarySentence() {
    const s = state.stats;
    if (state.occasion === 'single') {
      singleBookMetaCard.classList.remove('hidden');
      if (!s.singleBook) { warmSummaryLine.innerHTML = 'Nenhum livro encontrado.'; singleBookMetaCard.classList.add('hidden'); return; }
      const b = s.singleBook, sp = getSpecialBookForBook(b), rm = getSingleReadingMetrics(b);
      const bonusNote = sp ? ` · <strong>★ Bônus exclusivo desbloqueado!</strong>` : '';
      if (rm.isReading) {
        warmSummaryLine.innerHTML = `Lendo <strong>${escapeHtml(b.title)}</strong> (${escapeHtml(b.author)}) — progresso em <strong>${rm.progressText} (${rm.pct}%)</strong>${rm.days ? ` • <strong>${rm.days} ${rm.days === 1 ? 'dia' : 'dias'}</strong>` : ''}.${bonusNote}`;
      } else {
        warmSummaryLine.innerHTML = `Celebrando <strong>${escapeHtml(b.title)}</strong> (${escapeHtml(b.author)})${b.pages ? ` — <strong>${b.pages} páginas</strong>` : ''}${rm.days ? ` em <strong>${rm.days} ${rm.days === 1 ? 'dia' : 'dias'}</strong>` : (b.dateFormatted ? ` em <strong>${b.dateFormatted}</strong>` : '')}.${bonusNote}`;
      }
      const shown = b.artCover ? b.artCover.url : b.coverUrl;
      if (shown) { singleCoverPreview.src = shown; singleCoverPreview.classList.remove('hidden'); } else singleCoverPreview.classList.add('hidden');
      singleIsbnMetaText.innerHTML = `${b.isbn13 ? `ISBN-13: ${b.isbn13}` : 'ISBN-13: —'}<br>${b.isbn10 ? `ISBN-10: ${b.isbn10}` : 'ISBN-10: —'}<br>Capa: ${escapeHtml(b.artCover ? (b.artCover.img ? 'Escolhida por você ✓' : 'Sem capa') : b.coverSource ? `${b.coverSource} ✓` : 'Arte tipográfica')}`;
      return;
    }
    singleBookMetaCard.classList.add('hidden');
    if (s.totalBooks === 0) { warmSummaryLine.innerHTML = 'Nenhum livro concluído neste período.'; return; }
    const extraParts = []; if (s.readingNowCount > 0) extraParts.push(`${s.readingNowCount} lendo`); if (s.dnfCount > 0) extraParts.push(`${s.dnfCount} ${s.dnfCount === 1 ? 'desistência' : 'desistências'}`);
    const highlight = s.facts.genre || s.facts.author || s.facts.rating;
    warmSummaryLine.innerHTML = `Em <strong>${s.periodShort}</strong>: <strong>${s.totalBooks} ${s.totalBooks === 1 ? 'livro concluído' : 'livros concluídos'}</strong>${extraParts.length ? ` (${extraParts.join(' • ')})` : ''}, <strong>${s.totalPages.toLocaleString('pt-BR')} páginas</strong>${highlight ? ` e ${highlight.label.toLowerCase()}: <strong>${escapeHtml(highlight.value)}</strong>` : ''}.`;
  }
  // Estante para o Perfil: só leituras de CSV ou do exemplo (não o modo "livro único").
  window.rbGetShelf = () => (state.singleOnlyMode ? [] : state.booksAll).map(b => {
    const reading = b.readingState === 'reading' || b.status === 'currently-reading';
    const cur = Math.min(Number(b.pages) || 0, Math.max(0, Number(b.currentPage) || 0));
    return {
      title: b.title, author: b.author, coverUrl: b.coverUrl || '', pages: Number(b.pages) || 0,
      rating: Number(b.rating) || 0, genre: b.explicitGenre || b.genreResolved || '', ownGenre: !!b.ownGenre, year: b.year, month: b.month, date: b.dateFormatted || '', series: b.series || '', saga: b.saga || null,
      start: b.startDateFormatted || '', isbn: b.isbn13 || b.isbn10 || '', cover0: b.origCover ?? b.coverUrl ?? '',
      status: reading ? 'reading' : (b.status === 'read' ? 'read' : 'other'), csvProgress: !!b.hasCsvProgress, csvPages: !!b.hasExplicitPages,
      currentPage: reading ? cur : Number(b.pages) || 0,
      pct: reading && b.pages > 0 ? Math.round(cur / b.pages * 100) : null
    };
  }).filter(b => b.status !== 'other');
  // Séries ({isbn: nome}) e lugar na saga ({isbn: {id, name, pos, total}}) que o servidor achou no Hardcover entram na estante deste aparelho.
  window.rbApplySeries = (map, sagas = {}) => {
    let n = 0;
    for (const b of state.booksAll || []) { const k = b.isbn13 || b.isbn10 || '', s = map[k]; if (s && !b.series) { b.series = s; n++; } if (sagas[k]) b.saga = sagas[k]; }
    return n;
  };
  window.rbStudioPost = () => {
    const st = state.stats; if (!st) return null;
    if (state.occasion === 'single' && st.singleBook) {
      const b = st.singleBook, reading = b.readingState === 'reading' || b.status === 'currently-reading';
      const cur = Number(b.currentPage) || 0, pages = Number(b.pages) || 0;
      return reading && pages
        ? { kind: 'reading', title: b.title, author: b.author || '', cover: b.coverUrl || '', genre: b.genreResolved || b.explicitGenre || '', pct: Math.min(100, Math.round(cur / pages * 100)), body: `Página ${cur} de ${pages}.` }
        : { kind: 'review', title: b.title, author: b.author || '', cover: b.coverUrl || '', genre: b.genreResolved || b.explicitGenre || '', rating: b.rating > 0 ? Math.min(5, Math.max(0.5, Math.round(b.rating * 2) / 2)) : null, body: '' };
    }
    return null; // Retrospectivas e stories 9:16 são só para baixar.
  };
  // Adesivo 3:1 do livro, pronto para o feed.
  window.rbStudioSticker = () => new Promise(resolve => {
    const b = state.stats?.singleBook;
    if (!isStickerMode() || !b) return resolve(null);
    renderMainStory();
    try {
      storyCanvas.toBlob(blob => resolve(blob && { blob, title: b.title, author: b.author || '', cover: b.coverUrl || '', genre: b.genreResolved || b.explicitGenre || '', ...(getSingleReadingMetrics(b).isReading && { pct: getSingleReadingMetrics(b).pct }) }), 'image/webp', 0.9);
    } catch { resolve(null); } // capa sem CORS "suja" o canvas
  });
  window.rbTopGenres = () => (state.stats?.topGenres || []).map(g => g.name).filter(Boolean);
  window.rbGenreOf = title => (state.stats?.readBooks || []).find(b => b.title === title)?.genreResolved || '';
  function escapeHtml(str) { return String(str).replace(/[&<>"']/g, m => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[m])); }
  // Capa trocada só nas artes (b.artCover): { img, url }, com img null para "sem capa". Não mexe no coverUrl, que vai para a estante da conta.
  function editorCoverHTML(b) {
    const url = b.artCover ? b.artCover.url : b.coverUrl;
    return `<i>${url ? `<img src="${escapeHtml(window.rbThumb(url))}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">` : ''}</i>Trocar`;
  }
  function setArtCover(book, next) {
    if (book.artCover?.url.startsWith('blob:')) URL.revokeObjectURL(book.artCover.url);
    book.artCover = next;
    const row = [...genreEditorList.children].find(x => x.dataset.key === book.key); if (row) row.querySelector('.ed-cover').innerHTML = editorCoverHTML(book);
    computeStatsDataOnly(); updateSummarySentence(); renderAllThumbnails(); renderMainStory();
  }
  function openCoverChooser(key) {
    const book = state.booksAll.find(b => b.key === key); if (!book) return;
    window.rbOpenDialog('Trocar capa', `<form class="edc">
      <div class="rbp-dlg-head"><h3>Trocar capa</h3><button type="button" class="rbp-x" data-close aria-label="Fechar"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
      <p class="rbc-sum"><b>${escapeHtml(book.title)}</b><br>A troca vale só para as artes que você está criando agora.</p>
      <button type="button" class="btn btn-ghost" data-cv="find">Buscar capa de outra edição</button>
      <button type="button" class="btn btn-ghost" data-cv="photo">Enviar uma foto</button>
      <button type="button" class="btn btn-ghost" data-cv="none">Usar sem capa</button>
      ${book.artCover ? '<button type="button" class="btn btn-ghost" data-cv="reset">Voltar à capa original</button>' : ''}
      <p class="rbp-err" role="alert" hidden></p></form>`, d => {
      const err = d.querySelector('.rbp-err'), btns = d.querySelectorAll('[data-cv]');
      const done = (next, msg) => { setArtCover(book, next); d.close(); window.rbToast?.(msg); };
      d.addEventListener('click', async e => {
        const kind = e.target.closest('[data-cv]')?.dataset.cv; if (!kind) return;
        err.hidden = true;
        if (kind === 'none') return done({ img: null, url: '' }, 'Pronto! Este livro ficou sem capa.');
        if (kind === 'reset') return done(null, 'Capa original de volta.');
        let url = '';
        if (kind === 'photo') { const blob = await window.rbPickCover.photo(); if (blob) url = URL.createObjectURL(blob); }
        else url = await window.rbPickCover.find({ title: book.title, author: book.hasExplicitAuthor === false ? '' : book.author, isbn: book.isbn13 || book.isbn10 || '' });
        if (!url || !d.isConnected) return;
        btns.forEach(x => { x.disabled = true; });
        const img = await loadCorsImage(url);
        btns.forEach(x => { x.disabled = false; });
        if (!d.isConnected) return;
        if (!img) { err.textContent = 'Não foi possível usar essa capa. Escolha outra ou envie uma foto.'; err.hidden = false; return; }
        done({ img, url }, 'Pronto! Capa trocada.');
      });
    });
  }
  function renderGenreEditorUI() {
    if (state.occasion === 'single') { genreEditorDrawer.classList.add('hidden'); return; }
    const books = state.stats.readBooks;
    if (!books.length) { genreEditorDrawer.classList.add('hidden'); return; }
    genreEditorDrawer.classList.remove('hidden');
    genreEditorList.innerHTML = books.map((b) => `<div class="edition-row" data-key="${escapeHtml(b.key)}"><button type="button" class="ed-cover" aria-label="Trocar a capa de ${escapeHtml(b.title)}">${editorCoverHTML(b)}</button><span title="${escapeHtml(b.title)}">${escapeHtml(b.title)}</span><input type="text" class="ed-genre" placeholder="Gênero" value="${escapeHtml(b.genreResolved)}" /><input type="number" class="ed-rating" min="0" max="5" step="0.5" placeholder="Nota" value="${b.rating || ''}" /></div>`).join('');
    genreEditorList.querySelectorAll('.edition-row').forEach(row => {
      const k = row.dataset.key;
      const onEdit = () => {
        const gVal = row.querySelector('.ed-genre').value.trim(), rVal = parseFloat(row.querySelector('.ed-rating').value) || 0;
        state.booksAll.forEach(item => { if (item.key === k) { if (gVal !== getBookGenre(item)) item.ownGenre = !!gVal; item.explicitGenre = gVal; item.rating = Math.min(5, Math.max(0, rVal)); } });
        computeStatsDataOnly(); updateSummarySentence(); syncSingleStarsUI(); renderAllThumbnails(); renderMainStory();
      };
      row.querySelectorAll('input').forEach(inp => inp.addEventListener('input', onEdit));
      row.querySelector('.ed-cover').addEventListener('click', () => openCoverChooser(k));
    });
  }
  function syncSingleStarsUI() {
    const b = state.stats?.singleBook, rating = b ? b.rating : 0;
    const rm = getSingleReadingMetrics(b);
    if (singleStarsLabel) singleStarsLabel.textContent = rm.isReading ? 'Sua nota até agora' : 'Sua nota';
    singleStarsPicker.querySelectorAll('.star-pick').forEach(btn => btn.classList.toggle('lit', Number(btn.dataset.val) <= Math.round(rating)));
  }
  function syncSingleEditInputs() {
    if (state.occasion !== 'single' || !state.stats?.singleBook) return;
    const b = state.stats.singleBook, rm = getSingleReadingMetrics(b);

    statusFinishedBtn.classList.toggle('active', !rm.isReading);
    statusReadingBtn.classList.toggle('active', rm.isReading);
    singleProgressControl.classList.toggle('hidden', !rm.isReading);
    endDateFieldWrap.classList.toggle('hidden', rm.isReading);

    if (document.activeElement !== editSingleTitle) editSingleTitle.value = b.title || '';
    if (document.activeElement !== editSingleAuthor) editSingleAuthor.value = b.author || '';
    if (document.activeElement !== editSinglePages) editSinglePages.value = b.pages || '';
    if (document.activeElement !== editSingleGenre) editSingleGenre.value = b.explicitGenre || b.genreResolved || '';
    if (document.activeElement !== editSingleCurrentPage) editSingleCurrentPage.value = b.currentPage || '';
    if (document.activeElement !== editSingleStartDate) editSingleStartDate.value = b.startDateFormatted || '';
    if (document.activeElement !== editSingleDate) editSingleDate.value = b.dateFormatted || '';

    progressLivePct.textContent = `${rm.pct}%`;
    progressLiveFill.style.width = `${rm.pct}%`;
    progressLiveHint.textContent = rm.totalPages > 0
      ? `${rm.currentPage.toLocaleString('pt-BR')} de ${rm.totalPages.toLocaleString('pt-BR')} páginas lidas`
      : 'Informe o total de páginas para calcular a %';

    if (rm.isReading) {
      if (rm.days > 0) {
        singleDurationChip.textContent = `Tempo lendo até hoje: ${rm.days} ${rm.days === 1 ? 'dia' : 'dias'}`;
        singleDurationChip.classList.remove('hidden');
      } else {
        singleDurationChip.textContent = 'Preencha a data de início para contar os dias lendo';
        singleDurationChip.classList.remove('hidden');
      }
    } else if (rm.startTag && rm.endTag) {
      if (rm.days > 0) {
        singleDurationChip.textContent = `Duração calculada: ${rm.days} ${rm.days === 1 ? 'dia' : 'dias'}`;
      } else {
        singleDurationChip.textContent = 'Data de término precisa ser igual ou após o início';
      }
      singleDurationChip.classList.remove('hidden');
    } else {
      singleDurationChip.textContent = 'Preencha início e término para calcular quantos dias levou';
      singleDurationChip.classList.remove('hidden');
    }
  }
// =========================================================================
  // HELPERS GRÁFICOS CANVAS
  // =========================================================================
  function roundRect(c, x, y, w, h, r, fill, stroke, lw = 2) {
    const radius = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
    c.beginPath(); c.moveTo(x + radius, y); c.lineTo(x + w - radius, y); c.quadraticCurveTo(x + w, y, x + w, y + radius);
    c.lineTo(x + w, y + h - radius); c.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
    c.lineTo(x + radius, y + h); c.quadraticCurveTo(x, y + h, x, y + h - radius);
    c.lineTo(x, y + radius); c.quadraticCurveTo(x, y, x + radius, y); c.closePath();
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.stroke(); }
  }
  function drawCanvasProgressBar(c, x, y, w, h, pct, trackCol, fillCol, borderCol = null, lw = 0) {
    const p = Math.max(0, Math.min(100, Number(pct) || 0)), r = h / 2;
    roundRect(c, x, y, w, h, r, trackCol, borderCol, lw);
    if (p > 0) {
      const fw = Math.max(h, (w * p) / 100);
      c.save(); roundRect(c, x, y, w, h, r); c.clip();
      roundRect(c, x, y, Math.min(w, fw), h, r, fillCol, null, 0);
      c.restore();
      if (borderCol && lw > 0) roundRect(c, x, y, w, h, r, null, borderCol, lw);
    }
  }
  function drawImageCover(c, img, x, y, w, h) {
    const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
    if (!iw || !ih) return;
    c.save(); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
    const scale = Math.max(w / iw, h / ih), sw = w / scale, sh = h / scale;
    c.drawImage(img, (iw - sw) / 2, (ih - sh) / 2, sw, sh, x, y, w, h);
    c.restore();
  }
  function drawCleanText(c, text, x, y, withGlow = false, glowCol = 'rgba(255, 255, 255, 0.72)') { text = globalThis.rbT ? rbT(text) : text;
    c.save();
    if (withGlow) { c.shadowColor = glowCol; c.shadowBlur = 10; c.shadowOffsetX = 0; c.shadowOffsetY = 2; }
    else { c.shadowColor = 'transparent'; c.shadowBlur = 0; c.shadowOffsetX = 0; c.shadowOffsetY = 0; }
    c.fillText(String(text ?? ''), x, y); c.restore();
  }
  function getWrappedLines(c, text, maxW, maxLines = 2) { text = globalThis.rbT ? rbT(text) : text;
    const words = String(text || '').split(' '); let line = '', lines = [];
    for (let i = 0; i < words.length; i++) {
      const test = line + words[i] + ' ';
      if (c.measureText(test).width > maxW && i > 0) { lines.push(line.trim()); line = words[i] + ' '; } else line = test;
    }
    lines.push(line.trim());
    if (lines.length > maxLines) {
      lines = lines.slice(0, maxLines);
      const last = lines[maxLines - 1];
      lines[maxLines - 1] = last.length > 3 ? last.slice(0, -3).trimEnd() + '...' : last;
    }
    return lines;
  }
  function wrapText(c, text, x, y, maxW, lineH, maxLines = 2) {
    const lines = getWrappedLines(c, text, maxW, maxLines);
    lines.forEach((l, idx) => drawCleanText(c, l, x, y + idx * lineH));
    return lines.length * lineH;
  }
  function fitText(c, text, x, y, maxW, fontSize, fontFamily, weight = '700', withGlow = false, glowCol = 'rgba(255,255,255,0.72)') { text = globalThis.rbT ? rbT(text) : text;
    let sz = fontSize;
    while (sz > 16) { c.font = `${weight} ${sz}px ${fontFamily}`; if (c.measureText(text).width <= maxW) break; sz -= 1.5; }
    drawCleanText(c, text, x, y, withGlow, glowCol);
  }
  // Uma linha com a fonte atual, diminuída até caber: nome de autor nunca é cortado.
  function oneLine(c, text, x, y, maxW) { text = globalThis.rbT ? rbT(text) : text;
    const font = c.font, w = c.measureText(text).width;
    if (w > maxW) c.font = font.replace(/(\d+(?:\.\d+)?)px/, (_, n) => `${Math.floor(n * maxW / w * 10) / 10}px`);
    drawCleanText(c, text, x, y); c.font = font;
  }
  // Título grande quebra em mais linhas em vez de virar letra miúda. Só quando nem assim cabe o nome ganha "…", e o número do fim ("8 dias", "360") nunca some.
  function cutLines(c, text, maxW, maxLines) { text = globalThis.rbT ? rbT(text) : text;
    const [, head, tail] = /^(.*?)((?:, \d+\sdias?|: [\d.]+(?:\sdias?|\spágs)?)?)$/is.exec(text);
    const ok = l => l.length <= maxLines && l.every(x => c.measureText(x).width <= maxW);
    let h = head, lines = getWrappedLines(c, text, maxW, 99);
    while (!ok(lines) && h.length > 3) { h = h.slice(0, -1).trimEnd(); lines = getWrappedLines(c, `${h}…${tail}`, maxW, 99); }
    return lines.slice(0, maxLines);
  }
  const fitsIn = (c, text, maxW, maxLines) => { const l = getWrappedLines(c, text, maxW, 99); return l.length <= maxLines && l.every(x => c.measureText(x).width <= maxW); };
  // Um valor: uma linha enquanto a letra passar de `multi`; daí para baixo, até `lines` linhas, nunca menor que `min`.
  function fitBox(c, text, x, y, maxW, size, family, weight, { lines = 2, multi = size * 0.72, min = size * 0.55, center = false, list = null } = {}) { text = globalThis.rbT ? rbT(text) : text;
    if (list?.length > 1) { // lista de gêneros: sai um gênero inteiro antes de cortar um nome no meio
      c.font = `${weight} ${min}px ${family}`; let n = list.length; while (n > 1 && !fitsIn(c, list.slice(0, n).join(', '), maxW, lines)) n--;
      text = list.slice(0, n).join(', ');
    }
    let sz = size; const allowed = () => sz > multi ? 1 : lines;
    for (; sz > min; sz--) { c.font = `${weight} ${sz}px ${family}`; if (fitsIn(c, text, maxW, allowed())) break; }
    const ls = cutLines(c, text, maxW, allowed()), lh = sz * 1.12, y0 = ls.length < 2 ? y : center ? y - size * 0.35 + sz * 0.35 - (ls.length - 1) * lh / 2 : y - (size - sz) * 0.7;
    ls.forEach((l, i) => drawCleanText(c, l, x, y0 + i * lh));
  }
  // Uma lista: todos os itens com a MESMA letra; o nome grande ocupa duas linhas. Devolve a primeira linha de base de cada item.
  function fitList(c, texts, x, top, maxW, maxH, { size, min, gap, family = '"Plus Jakarta Sans", sans-serif', weight = '700', center = false }) {
    let sz = size, rows; const minGap = gap * 0.35, tall = () => rows.reduce((n, l) => n + l.length, 0) * sz * 1.14 + (rows.length - 1) * minGap;
    for (; ; sz--) {
      c.font = `${weight} ${sz}px ${family}`; rows = texts.map(t => cutLines(c, t, maxW, 2));
      if (sz <= min || (texts.every(t => fitsIn(c, t, maxW, 2)) && tall() <= maxH)) break;
    }
    const lh = sz * 1.14, textH = rows.reduce((n, l) => n + l.length, 0) * lh, g = rows.length > 1 ? Math.max(0, Math.min(gap, (maxH - textH) / (rows.length - 1))) : 0;
    let y = top + sz * 0.88 + (center ? Math.max(0, (maxH - textH - g * (rows.length - 1)) / 2) : 0);
    return rows.map(ls => { const y0 = y; ls.forEach(l => { drawCleanText(c, l, x, y); y += lh; }); y += g; return y0; });
  }
  function drawStarRow(c, rating, x, y, size, litColor, emptyColor, align = 'left', withGlow = false, glowCol = 'rgba(0,0,0,0.65)') {
    if (!(rating > 0)) return; // livro sem nota não ganha estrelas
    c.save(); c.textAlign = 'left'; const gap = size * 1.15, totalW = gap * 4 + size;
    let startX = x; if (align === 'center') startX = x - totalW / 2; else if (align === 'right') startX = x - totalW;
    const r = Math.round(rating * 2) / 2; c.font = `700 ${size}px "Plus Jakarta Sans", sans-serif`;
    for (let i = 1; i <= 5; i++) { c.fillStyle = i <= r ? litColor : emptyColor; drawCleanText(c, '★', startX + (i - 1) * gap, y, withGlow, glowCol); }
    c.restore();
  }
  function drawBarcode(c, x, y, w, h, color, vertical = false) {
    c.save(); c.fillStyle = color;
    if (!vertical) { let cx = x, i = 0; while (cx < x + w - 4) { const bw = (i % 4 === 0) ? 7 : (i % 3 === 0 ? 4 : 2); c.fillRect(cx, y, Math.min(bw, x + w - cx), h); cx += bw + ((i % 2 === 0) ? 4 : 6); i++; } }
    else { let cy = y, i = 0; while (cy < y + h - 4) { const bh = (i % 4 === 0) ? 6 : (i % 2 === 0 ? 3 : 2); c.fillRect(x, cy, w, Math.min(bh, y + h - cy)); cy += bh + ((i % 3 === 0) ? 4 : 6); i++; } }
    c.restore();
  }
  function drawChecker(c, x, y, cols, rows, sz, col1, col2) {
    for (let r = 0; r < rows; r++) for (let col = 0; col < cols; col++) { c.fillStyle = (r + col) % 2 === 0 ? col1 : col2; c.fillRect(x + col * sz, y + r * sz, sz, sz); }
  }
  function drawGlobeWireframe(c, cx, cy, rx, ry, color, lw = 2.5) {
    c.save(); c.strokeStyle = color; c.lineWidth = lw;
    c.beginPath(); c.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); c.stroke();
    c.beginPath(); c.ellipse(cx, cy, rx * 0.52, ry, 0, 0, Math.PI * 2); c.stroke();
    c.beginPath(); c.moveTo(cx - rx, cy); c.lineTo(cx + rx, cy); c.stroke();
    c.beginPath(); c.moveTo(cx, cy - ry); c.lineTo(cx, cy + ry); c.stroke();
    c.restore();
  }
  function drawTargetIcon(c, cx, cy, r, color) {
    c.save(); c.strokeStyle = color; c.lineWidth = 3;
    c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.stroke();
    c.beginPath(); c.arc(cx, cy, r * 0.35, 0, Math.PI * 2); c.stroke();
    c.beginPath(); c.moveTo(cx - r * 1.4, cy); c.lineTo(cx + r * 1.4, cy); c.moveTo(cx, cy - r * 1.4); c.lineTo(cx, cy + r * 1.4); c.stroke();
    c.restore();
  }
  // Maior letra (até `size`) em que a palavra mais comprida cabe na largura.
  function wordFont(c, text, maxW, size) { text = globalThis.rbT ? rbT(text) : text;
    const font = z => `700 ${z}px "Fraunces", Georgia, serif`; c.font = font(size);
    const w = Math.max(...String(text).split(' ').map(x => c.measureText(x).width)); if (w > maxW) { size = Math.floor(size * maxW / w); c.font = font(size); }
    return size;
  }
  function drawBookCoverOrArt(c, book, x, y, w, h, bg1, bg2, fg) {
    if (book && book.coverImg) { c.save(); roundRect(c, x, y, w, h, 14); c.clip(); drawImageCover(c, book.coverImg, x, y, w, h); c.restore(); return; }
    const g = c.createLinearGradient(x, y, x + w, y + h); g.addColorStop(0, bg1); g.addColorStop(1, bg2);
    roundRect(c, x, y, w, h, 14, g, 'rgba(0,0,0,0.12)', 2);
    c.save(); c.fillStyle = fg; c.textAlign = 'center'; const title = book ? book.title : 'LIVRO', tz = wordFont(c, title, w - 24, 26);
    wrapText(c, title, x + w / 2, y + h * 0.4, w - 24, tz * 1.23, 4);
    if (book) { c.font = '600 16px "Plus Jakarta Sans", sans-serif'; oneLine(c, book.author.toUpperCase(), x + w / 2, y + h - 36, w - 26); }
    c.restore();
  }
  function drawEmptyStory(c) {
    c.fillStyle = '#FAF6F0'; c.fillRect(0, 0, W, H); c.fillStyle = '#2D231E'; c.textAlign = 'center';
    c.font = '700 48px "Fraunces", Georgia, serif'; c.fillText('Páginas em branco', W / 2, H / 2 - 20);
    c.fillStyle = '#786A60'; c.font = '500 28px "Plus Jakarta Sans", sans-serif'; c.fillText('Nenhum livro concluído neste período.', W / 2, H / 2 + 40);
  }
  function asymmetricCardPath(c, x, y, w, h, rTL, rOther) {
    const tl = Math.min(rTL, w * 0.85, h * 0.85), ro = Math.min(rOther, w * 0.25, h * 0.25);
    c.beginPath(); c.moveTo(x + tl, y); c.lineTo(x + w - ro, y); c.quadraticCurveTo(x + w, y, x + w, y + ro);
    c.lineTo(x + w, y + h - ro); c.quadraticCurveTo(x + w, y + h, x + w - ro, y + h);
    c.lineTo(x + ro, y + h); c.quadraticCurveTo(x, y + h, x, y + h - ro);
    c.lineTo(x, y + tl); c.quadraticCurveTo(x, y, x + tl, y); c.closePath();
  }
  function drawRetroBookIconGlyph(c, x, y, iconSize, theme) {
    const sc = iconSize / 64;
    c.save(); c.translate(x, y); c.scale(sc, sc);
    const boxGrad = c.createLinearGradient(0, 0, 64, 64);
    boxGrad.addColorStop(0, theme.boxTop); boxGrad.addColorStop(1, theme.boxBot);
    roundRect(c, 0, 0, 64, 64, 16, boxGrad, theme.boxBorder, 2.4);
    c.fillStyle = theme.bookFill;
    c.beginPath(); c.moveTo(16, 18); c.bezierCurveTo(22, 18, 28, 20.5, 32, 25); c.bezierCurveTo(36, 20.5, 42, 18, 48, 18);
    c.lineTo(48, 46); c.bezierCurveTo(42, 46, 36, 48, 32, 52.5); c.bezierCurveTo(28, 48, 22, 46, 16, 46); c.closePath(); c.fill();
    c.strokeStyle = theme.spineColor; c.lineWidth = 2.6; c.lineCap = 'round';
    c.beginPath(); c.moveTo(32, 25); c.lineTo(32, 52.5); c.stroke();
    const bmGrad = c.createLinearGradient(39, 13, 47, 29);
    bmGrad.addColorStop(0, theme.bmTop); bmGrad.addColorStop(1, theme.bmBot);
    c.fillStyle = bmGrad;
    c.beginPath(); c.moveTo(39, 13); c.lineTo(47, 13); c.lineTo(47, 29); c.lineTo(43, 25.5); c.lineTo(39, 29); c.closePath(); c.fill();
    c.restore();
  }
  function drawRetroBookLogoPill(c, centerX, baselineY, customName, theme) {
    c.save(); c.textAlign = 'left';
    const retroFont = 'italic 600 30px "Fraunces", Georgia, serif', bookFont = '800 30px "Plus Jakarta Sans", sans-serif';
    c.font = retroFont; const wRetro = c.measureText('Retro').width;
    c.font = bookFont; const wBook = c.measureText('Book').width;
    const prefix = customName ? `${customName} • ` : '';
    c.font = '600 22px "Plus Jakarta Sans", sans-serif';
    const wPre = prefix ? c.measureText(prefix).width : 0;
    const wAv = signW(prefix, 34), iconSize = 34, gap = 11, contentW = wAv + wPre + iconSize + gap + wRetro + wBook;
    const pillW = contentW + 64, pillH = 58, pillX = centerX - pillW / 2, pillY = baselineY - 39;
    roundRect(c, pillX, pillY, pillW, pillH, 29, theme.pillBg, theme.pillBorder, 1.5);
    let curX = centerX - contentW / 2;
    if (wAv) { drawSignAvatar(c, curX, baselineY - 10, 34); curX += wAv; }
    if (prefix) { c.font = '600 22px "Plus Jakarta Sans", sans-serif'; c.fillStyle = theme.nameColor; drawCleanText(c, prefix, curX, baselineY - 2); curX += wPre; }
    drawRetroBookIconGlyph(c, curX, baselineY - 26, iconSize, theme);
    const textX = curX + iconSize + gap;
    c.font = retroFont; c.fillStyle = theme.retroColor; drawCleanText(c, 'Retro', textX, baselineY);
    const bookX = textX + wRetro, wordGrad = c.createLinearGradient(bookX, baselineY - 22, bookX + wBook, baselineY);
    wordGrad.addColorStop(0, theme.bookGrad1); wordGrad.addColorStop(1, theme.bookGrad2);
    c.font = bookFont; c.fillStyle = wordGrad; drawCleanText(c, 'Book', bookX, baselineY);
    c.restore();
  }
  function drawRetroBookInlineRight(c, rightX, baselineY, theme) {
    c.save(); c.textAlign = 'left';
    const retroFont = 'italic 600 32px "Fraunces", Georgia, serif', bookFont = '800 32px "Plus Jakarta Sans", sans-serif';
    c.font = retroFont; const wRetro = c.measureText('Retro').width;
    c.font = bookFont; const wBook = c.measureText('Book').width;
    const iconSize = 36, gap = 11, totalW = iconSize + gap + wRetro + wBook, startX = rightX - totalW;
    drawRetroBookIconGlyph(c, startX, baselineY - 27, iconSize, theme);
    const textX = startX + iconSize + gap;
    c.font = retroFont; c.fillStyle = theme.retroColor; drawCleanText(c, 'Retro', textX, baselineY);
    const bookX = textX + wRetro, wordGrad = c.createLinearGradient(bookX, baselineY - 24, bookX + wBook, baselineY);
    wordGrad.addColorStop(0, theme.bookGrad1); wordGrad.addColorStop(1, theme.bookGrad2);
    c.font = bookFont; c.fillStyle = wordGrad; drawCleanText(c, 'Book', bookX, baselineY);
    c.restore();
  }
  function drawRetroBookBlueBadge(c, centerX, baselineY, customName = '') {
    drawRetroBookLogoPill(c, centerX, baselineY, customName, {
      pillBg: '#111E4F', pillBorder: 'rgba(96, 165, 250, 0.45)', nameColor: '#CBD5E1',
      boxTop: '#1E3A8A', boxBot: '#090D1F', boxBorder: 'rgba(147, 197, 253, 0.5)',
      bookFill: '#F8FAFC', spineColor: '#090D1F', bmTop: '#60A5FA', bmBot: '#38BDF8',
      retroColor: '#F8FAFC', bookGrad1: '#93C5FD', bookGrad2: '#38BDF8'
    });
  }
  function drawRetroBookBrandRight(c, rightX, baselineY) {
    drawRetroBookInlineRight(c, rightX, baselineY, {
      boxTop: '#241E42', boxBot: '#141126', boxBorder: 'rgba(196, 181, 253, 0.45)',
      bookFill: '#ECE9FF', spineColor: '#141126', bmTop: '#A78BFA', bmBot: '#38BDF8',
      retroColor: '#ECE9FF', bookGrad1: '#C4B5FD', bookGrad2: '#7DD3FC'
    });
  }
  function drawStylizedAtmosphere(c, arcY = 880) {
    const baseBg = c.createLinearGradient(0, 0, W * 0.4, H);
    baseBg.addColorStop(0, '#141126'); baseBg.addColorStop(0.45, '#1C1738'); baseBg.addColorStop(0.8, '#131024'); baseBg.addColorStop(1, '#0B0914');
    c.fillStyle = baseBg; c.fillRect(0, 0, W, H);
    c.save(); c.globalCompositeOperation = 'screen';
    const g1 = c.createRadialGradient(260, 500, 30, 260, 500, 660);
    g1.addColorStop(0, 'rgba(139, 92, 246, 0.34)'); g1.addColorStop(0.55, 'rgba(79, 70, 229, 0.14)'); g1.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g1; c.fillRect(0, 0, W, H);
    const g2 = c.createRadialGradient(850, 990, 40, 850, 990, 700);
    g2.addColorStop(0, 'rgba(56, 189, 248, 0.22)'); g2.addColorStop(0.5, 'rgba(99, 102, 241, 0.12)'); g2.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g2; c.fillRect(0, 0, W, H);
    const g3 = c.createRadialGradient(540, 1570, 30, 540, 1570, 640);
    g3.addColorStop(0, 'rgba(192, 132, 252, 0.24)'); g3.addColorStop(0.6, 'rgba(67, 56, 202, 0.1)'); g3.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g3; c.fillRect(0, 0, W, H);
    c.restore();
    c.save();
    c.strokeStyle = 'rgba(167, 139, 250, 0.075)'; c.lineWidth = 1.5;
    for (let x = 90; x < W; x += 150) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke(); }
    for (let y = 120; y < H; y += 150) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
    c.strokeStyle = 'rgba(196, 181, 253, 0.13)'; c.lineWidth = 2;
    c.beginPath(); c.arc(W / 2, arcY, 470, 0, Math.PI * 2); c.stroke();
    c.setLineDash([10, 16]); c.strokeStyle = 'rgba(125, 211, 252, 0.15)';
    c.beginPath(); c.arc(W / 2, arcY, 595, 0, Math.PI * 2); c.stroke(); c.setLineDash([]);
    [{ x: 118, y: 225, s: 12, col: '#DDD6FE' }, { x: 962, y: 275, s: 14, col: '#BAE6FD' }, { x: 90, y: 940, s: 11, col: '#C4B5FD' }, { x: 992, y: 1000, s: 11, col: '#F5D0FE' }, { x: 118, y: 1425, s: 13, col: '#BAE6FD' }, { x: 960, y: 1670, s: 12, col: '#DDD6FE' }].forEach(sp => {
      c.fillStyle = sp.col; c.beginPath();
      c.moveTo(sp.x, sp.y - sp.s); c.quadraticCurveTo(sp.x, sp.y, sp.x + sp.s, sp.y);
      c.quadraticCurveTo(sp.x, sp.y, sp.x, sp.y + sp.s); c.quadraticCurveTo(sp.x, sp.y, sp.x - sp.s, sp.y);
      c.quadraticCurveTo(sp.x, sp.y, sp.x, sp.y - sp.s); c.fill();
    });
    c.restore();
  }
  function drawMiniBookBadge(c, cx, cy, size, fillCol) {
    c.save(); c.translate(cx, cy);
    c.fillStyle = fillCol; c.beginPath(); c.arc(0, 0, size / 2, 0, Math.PI * 2); c.fill();
    c.scale(size / 64, size / 64); c.translate(-32, -32);
    c.fillStyle = '#ECE9FF';
    c.beginPath(); c.moveTo(16, 19); c.bezierCurveTo(22, 19, 28, 21.5, 32, 26); c.bezierCurveTo(36, 21.5, 42, 19, 48, 19);
    c.lineTo(48, 45); c.bezierCurveTo(42, 45, 36, 47, 32, 51); c.bezierCurveTo(28, 47, 22, 45, 16, 45); c.closePath(); c.fill();
    c.strokeStyle = fillCol; c.lineWidth = 2.6; c.beginPath(); c.moveTo(32, 26); c.lineTo(32, 51); c.stroke();
    c.fillStyle = '#A78BFA';
    c.beginPath(); c.moveTo(39, 14); c.lineTo(47, 14); c.lineTo(47, 29); c.lineTo(43, 25.5); c.lineTo(39, 29); c.closePath(); c.fill();
    c.restore();
  }
  function drawAsymmetricBookCover(c, boxX, boxY, boxW, boxH, rTL, rOther, book) {
    c.save();
    c.shadowColor = 'rgba(10, 8, 26, 0.45)'; c.shadowBlur = 32; c.shadowOffsetY = 14;
    asymmetricCardPath(c, boxX, boxY, boxW, boxH, rTL, rOther);
    c.fillStyle = '#141126'; c.fill();
    c.shadowBlur = 0; c.shadowOffsetY = 0;
    c.save(); asymmetricCardPath(c, boxX, boxY, boxW, boxH, rTL, rOther); c.clip();
    const bgGrad = c.createLinearGradient(boxX, boxY, boxX + boxW, boxY + boxH);
    bgGrad.addColorStop(0, 'rgba(30, 26, 54, 0.96)'); bgGrad.addColorStop(1, 'rgba(12, 10, 24, 0.98)');
    c.fillStyle = bgGrad; c.fillRect(boxX, boxY, boxW, boxH);
    const innerGlow = c.createRadialGradient(boxX + boxW * 0.35, boxY + boxH * 0.25, 10, boxX + boxW * 0.4, boxY + boxH * 0.3, boxW * 0.85);
    innerGlow.addColorStop(0, 'rgba(196, 181, 253, 0.16)'); innerGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    c.fillStyle = innerGlow; c.fillRect(boxX, boxY, boxW, boxH);
    const pad = Math.min(32, Math.round(boxW * 0.08)), availW = boxW - pad * 2, availH = boxH - pad * 2;
    let aspect = 2 / 3;
    if (book && book.coverImg && book.coverImg.naturalWidth && book.coverImg.naturalHeight) aspect = Math.max(0.55, Math.min(0.85, book.coverImg.naturalWidth / book.coverImg.naturalHeight));
    let bookH = availH * 0.95, bookW = bookH * aspect;
    if (bookW > availW * 0.95) { bookW = availW * 0.95; bookH = bookW / aspect; }
    c.save(); c.translate(boxX + boxW / 2 + 4, boxY + boxH / 2); c.rotate(0.068);
    const bx = -bookW / 2, by = -bookH / 2;
    c.save(); c.shadowColor = 'rgba(0,0,0,0.75)'; c.shadowBlur = 22; c.shadowOffsetX = -5; c.shadowOffsetY = 12;
    roundRect(c, bx, by, bookW, bookH, 10, '#18181D', null); c.restore();
    c.save(); roundRect(c, bx, by, bookW, bookH, 10, null, null); c.clip();
    if (book && book.coverImg) { c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; drawImageCover(c, book.coverImg, bx, by, bookW, bookH); }
    else {
      const [cTop, cBot, cAccent] = book.palette || ['#2B1D42', '#130E24', '#FBBF24'];
      const cg = c.createLinearGradient(bx, by, bx + bookW, by + bookH); cg.addColorStop(0, cTop); cg.addColorStop(1, cBot);
      c.fillStyle = cg; c.fillRect(bx, by, bookW, bookH);
      c.strokeStyle = 'rgba(255,255,255,0.22)'; c.lineWidth = 1.5; c.strokeRect(bx + 12, by + 12, bookW - 24, bookH - 24);
      c.textAlign = 'center'; c.fillStyle = cAccent; c.font = '800 11px "JetBrains Mono", monospace';
      c.fillText((book.genreResolved || 'EDIÇÃO ESPECIAL').toUpperCase(), 0, by + 34);
      c.strokeStyle = cAccent; c.lineWidth = 1.5; c.beginPath(); c.moveTo(-22, by + 46); c.lineTo(22, by + 46); c.stroke();
      c.fillStyle = '#FAF9F6'; c.font = `800 ${Math.max(16, Math.round(bookW * 0.115))}px "Fraunces", Georgia, serif`;
      wrapText(c, book.title, 0, by + bookH * 0.36, bookW - 34, Math.max(20, Math.round(bookW * 0.13)), 4);
      c.fillStyle = 'rgba(250,249,246,0.82)'; c.font = '700 13px "Plus Jakarta Sans", sans-serif';
      wrapText(c, book.author.toUpperCase(), 0, by + bookH - 28, bookW - 30, 16, 2);
    }
    const spineCrease = c.createLinearGradient(bx, by, bx + 18, by);
    spineCrease.addColorStop(0, 'rgba(255,255,255,0.26)'); spineCrease.addColorStop(0.35, 'rgba(0,0,0,0.35)');
    spineCrease.addColorStop(0.7, 'rgba(255,255,255,0.12)'); spineCrease.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = spineCrease; c.fillRect(bx, by, 18, bookH);
    c.restore(); roundRect(c, bx, by, bookW, bookH, 10, null, 'rgba(255,255,255,0.28)', 1.5);
    c.restore(); c.restore();
    asymmetricCardPath(c, boxX, boxY, boxW, boxH, rTL, rOther);
    c.strokeStyle = 'rgba(255,255,255,0.36)'; c.lineWidth = 2.5; c.stroke();
    c.restore();
  }

  // TEMPLATE 1: MOSAICO GLOW
  // Grade do Mosaico conforme a quantidade de livros (nenhuma capa se repete). Área das capas: x 86 a 994, y 274 a 1162.
  function mosaicSlotsFor(n) {
    const x0 = 86, y0 = 274, areaW = 908, areaH = 888, gap = 18;
    if (n >= 10) {
      const w = 213.5, smallH = 284, largeH = 354;
      return [[0, 352, largeH], [0, 724, largeH], [1, 274, smallH], [1, 576, smallH], [1, 878, smallH], [2, 274, smallH], [2, 576, smallH], [2, 878, smallH], [3, 312, largeH], [3, 684, largeH]]
        .map(([col, y, h]) => ({ x: x0 + col * (w + gap), y, w, h }));
    }
    if (n === 3) return [{ x: x0 + 4, y: y0, w: 592, h: areaH }, { x: x0 + 614, y: y0, w: 290, h: 435 }, { x: x0 + 614, y: y0 + 453, w: 290, h: 435 }]; // o favorito grande e dois ao lado
    const rows = { 1: [1], 2: [2], 4: [2, 2], 5: [2, 3], 6: [3, 3], 7: [3, 4], 8: [4, 4], 9: [3, 3, 3] }[n];
    const maxH = (areaH - gap * (rows.length - 1)) / rows.length;
    const hs = rows.map(k => Math.min(maxH, (areaW - gap * (k - 1)) / k * 1.5)); // capas sempre em 2:3
    let y = y0 + (areaH - hs.reduce((a, h) => a + h, 0) - gap * (rows.length - 1)) / 2;
    return rows.flatMap((k, i) => {
      const h = hs[i], w = h / 1.5, x = x0 + (areaW - k * w - gap * (k - 1)) / 2, top = y;
      y += h + gap;
      return Array.from({ length: k }, (_, j) => ({ x: x + j * (w + gap), y: top, w, h }));
    });
  }
  function drawAnnualMosaico(c, s, showStats, showStars) {
    c.fillStyle = '#090A0F'; c.fillRect(0, 0, W, H);
    c.strokeStyle = 'rgba(147, 197, 253, 0.04)'; c.lineWidth = 1.5;
    for (let x = 54; x < W; x += 66) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke(); }
    for (let y = 54; y < H; y += 66) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
    const glow = c.createRadialGradient(W / 2, 740, 40, W / 2, 740, 580);
    glow.addColorStop(0, 'rgba(59, 130, 246, 0.28)'); glow.addColorStop(0.55, 'rgba(99, 102, 241, 0.14)'); glow.addColorStop(1, 'rgba(9, 10, 15, 0)');
    c.fillStyle = glow; c.fillRect(0, 0, W, H);

    c.textAlign = 'center';
    const pillLabel = (s.periodShort || 'RETROBOOK').toUpperCase();
    c.font = '700 18px "JetBrains Mono", monospace';
    const pillW = Math.max(300, c.measureText(pillLabel).width + 54);
    roundRect(c, W / 2 - pillW / 2, 86, pillW, 40, 20, '#111E4F', 'rgba(96, 165, 250, 0.42)', 1.5);
    c.fillStyle = '#DBEAFE'; c.fillText(pillLabel, W / 2, 112);

    const titleText = s.occasion === 'monthly' ? `Leituras • ${MONTHS_PT[s.selectedMonth]}` : (s.heroStamp === 'BOOK' ? 'Minhas Leituras' : `Leituras ${s.heroStamp}`);
    const tg = c.createLinearGradient(220, 148, 860, 244);
    tg.addColorStop(0, '#FFFFFF'); tg.addColorStop(0.65, '#E2E8F0'); tg.addColorStop(1, '#93C5FD');
    c.fillStyle = tg; fitText(c, titleText, W / 2, 224, 900, 86, '"Plus Jakarta Sans", sans-serif', '800');

    const cardPalettes = [['#F8FAFC', '#E2E8F0'], ['#1D4ED8', '#172554'], ['#1E3A8A', '#0F172A'], ['#312E81', '#1E1B4B'], ['#0F766E', '#134E4A'], ['#4338CA', '#1E1B4B'], ['#0369A1', '#0C4A6E'], ['#1E293B', '#0F172A'], ['#2563EB', '#1E3A8A'], ['#0E7490', '#164E63']];
    const books = s.topBooks && s.topBooks.length ? s.topBooks : [{ title: 'RetroBook' }];

    mosaicSlotsFor(books.length).forEach((slot, idx) => {
      const cx = slot.x, cy = slot.y, colW = slot.w, ch = slot.h, bk = books[idx], hero = idx === 0;
      const titleSize = colW > 213.5 ? Math.round(colW * 0.1) : hero ? 24 : 21; // capa maior, título maior (livro sem capa)
      const [bgTop, bgBot] = hero ? ['#F8FAFC', '#E2E8F0'] : cardPalettes[idx % cardPalettes.length];
      c.save();
      c.shadowColor = hero ? 'rgba(147, 197, 253, 0.52)' : 'rgba(0, 0, 0, 0.48)';
      c.shadowBlur = hero ? 26 : 16; c.shadowOffsetY = 8;
      const cardGrad = c.createLinearGradient(cx, cy, cx + colW, cy + ch);
      cardGrad.addColorStop(0, bgTop); cardGrad.addColorStop(1, bgBot);
      roundRect(c, cx, cy, colW, ch, 18, cardGrad, hero ? 'rgba(255,255,255,0.92)' : 'rgba(147,197,253,0.36)', hero ? 3 : 1.5);
      c.shadowBlur = 0; c.shadowOffsetY = 0;
      c.save(); roundRect(c, cx + 3, cy + 3, colW - 6, ch - 6, 15); c.clip();
      if (bk && bk.coverImg) { drawImageCover(c, bk.coverImg, cx + 3, cy + 3, colW - 6, ch - 6); }
      else if (bk) {
        const crease = c.createLinearGradient(cx, cy, cx + 16, cy);
        crease.addColorStop(0, 'rgba(255,255,255,0.22)'); crease.addColorStop(0.4, 'rgba(0,0,0,0.28)'); crease.addColorStop(1, 'rgba(0,0,0,0)');
        c.fillStyle = crease; c.fillRect(cx, cy, 16, ch);
        c.strokeStyle = hero ? 'rgba(15,23,42,0.16)' : 'rgba(255,255,255,0.16)'; c.lineWidth = 1.5;
        c.strokeRect(cx + 16, cy + 16, colW - 32, ch - 32);
        c.textAlign = 'center'; c.fillStyle = hero ? '#0F172A' : '#F8FAFC';
        const tz = wordFont(c, bk.title, colW - 36, titleSize);
        wrapText(c, bk.title, cx + colW / 2 + 3, cy + ch * 0.44, colW - 36, Math.round(tz * 1.22), 4);
      }
      c.restore(); c.restore();
    });

    const cardX = 86, cardW = 908, pick = factPicker(s, ...(showStats ? [] : NUM_FACTS));
    let yBot = showStats ? 1214 : 1320;
    if (showStats) {
      const statH = 200;
      roundRect(c, cardX, yBot, cardW, statH, 24, 'rgba(15, 23, 42, 0.80)', 'rgba(96, 165, 250, 0.30)', 1.5);
      const pagesCol = s.totalPages ? { label: 'Páginas lidas', value: s.totalPages.toLocaleString('pt-BR') } : pick('rating', 'month'), dayCol = s.occasion === 'monthly' ? pick('genres', 'day', 'rating', 'avg') : pick('day', 'genres', 'rating', 'avg');
      const cols = [s.facts.books, pagesCol, dayCol].map(f => ({ k: f.label.toUpperCase(), v: f.value, list: f.list }));
      const colW3 = cardW / 3;
      cols.forEach((cl, i) => {
        const cx = cardX + colW3 * i + colW3 / 2;
        if (i > 0) { c.strokeStyle = 'rgba(96,165,250,0.2)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(cardX + colW3 * i, yBot + 36); c.lineTo(cardX + colW3 * i, yBot + statH - 36); c.stroke(); }
        c.textAlign = 'center'; c.fillStyle = '#93C5FD'; c.font = '700 17px "JetBrains Mono", monospace'; c.fillText(cl.k, cx, yBot + 64);
        c.fillStyle = '#FFFFFF';
        if (cl.list?.length > 1) fitList(c, cl.list, cx, yBot + 82, colW3 - 30, 104, { size: 30, min: 20, gap: 4, family: '"Fraunces", Georgia, serif', center: true });
        else fitText(c, cl.v, cx, yBot + 138, colW3 - 36, 54, '"Fraunces", Georgia, serif', '700');
      });
      yBot += statH + 30;
    }

    const fA = pick('author', 'fast', 'longest'), fG = pick('genres', 'best', 'streak', 'longest'), hasFacts = Boolean(fA.value || fG.value);
    const hasFav = showStars && s.favoriteBook, highlightH = (hasFav ? 294 : 200) - (hasFacts ? 0 : 178);
    if (hasFacts || hasFav) roundRect(c, cardX, yBot, cardW, highlightH, 24, 'rgba(17, 30, 79, 0.78)', 'rgba(147, 197, 253, 0.38)', 1.5);
    const padX = cardX + 40, halfW = (cardW - 80) / 2;
    c.textAlign = 'left'; c.fillStyle = '#93C5FD'; c.font = '700 17px "JetBrains Mono", monospace'; c.fillText(fA.id === 'author' ? 'AUTOR MAIS LIDO' : fA.label.toUpperCase(), padX, yBot + 52);
    c.fillStyle = '#FFFFFF'; c.font = '700 31px "Fraunces", Georgia, serif'; fitBox(c, fA.value, padX, yBot + 98, halfW - 24, 31, '"Fraunces", Georgia, serif', '700', { multi: 31, min: 25 });
    const midX = cardX + cardW / 2;
    c.strokeStyle = 'rgba(147,197,253,0.22)'; c.lineWidth = 1.5; c.beginPath(); if (fG.value) c.moveTo(midX, yBot + 34); c.lineTo(midX, yBot + 156); c.stroke();
    const rightColX = midX + 34;
    c.fillStyle = '#60A5FA'; c.font = '700 17px "JetBrains Mono", monospace'; c.fillText(fG.label.toUpperCase(), rightColX, yBot + 52);
    c.fillStyle = '#FFFFFF'; c.font = '700 31px "Fraunces", Georgia, serif'; fitBox(c, fG.value, rightColX, yBot + 98, halfW - 24, 31, '"Fraunces", Georgia, serif', '700', { multi: 31, min: 25, list: fG.list });

    if (hasFav) {
      const favTopY = yBot + (hasFacts ? 178 : 0);
      c.strokeStyle = 'rgba(147,197,253,0.22)'; c.beginPath(); if (hasFacts) c.moveTo(padX, favTopY); c.lineTo(cardX + cardW - 40, favTopY); c.stroke();
      c.fillStyle = '#93C5FD'; c.font = '700 16px "JetBrains Mono", monospace'; c.fillText(favLabel(s).toUpperCase(), padX, favTopY + 38);
      drawStarRow(c, s.favoriteBook.rating, padX, favTopY + 82, 28, '#FBBF24', 'rgba(255,255,255,0.22)', 'left');
      c.fillStyle = '#F8FAFC'; c.font = '700 26px "Plus Jakarta Sans", sans-serif';
      wrapText(c, s.favoriteBook.title, s.favoriteBook.rating ? padX + 188 : padX, favTopY + 80, cardW - 270, 30, 1);
    }
    drawRetroBookBlueBadge(c, W / 2, H - 64, s.readerName);
  }

  // TEMPLATE 2: TOP 5 CARDS
  const CARD_SPINES = [
    { top: '#8B7AE8', mid: '#D4D6DC', bot: '#C9C4B5', rankLabel: '1º LIVRO TOP' },
    { top: '#869BE8', mid: '#D2D5DC', bot: '#E0BA65', rankLabel: '2º LIVRO TOP' },
    { top: '#E8BD5A', mid: '#D4D5DB', bot: '#8A78E6', rankLabel: '3º LIVRO TOP' },
    { top: '#8A78E6', mid: '#D4D6DC', bot: '#8ED0F2', rankLabel: '4º LIVRO TOP' },
    { top: '#E8CC58', mid: '#92CDF0', bot: '#86B856', rankLabel: '5º LIVRO TOP' }
  ];
  function drawWrappedCollectorCard(c, opts) {
    const { x, y, w, h, rot, rankIdx, book, stampLabel, showStats, showStars } = opts;
    const spine = CARD_SPINES[rankIdx] || CARD_SPINES[0];
    c.save(); c.translate(x, y); c.rotate(rot);
    c.shadowColor = 'rgba(0,0,0,0.65)'; c.shadowBlur = 30; c.shadowOffsetY = 14;
    const archH = 26, rBot = 14;
    const cardPath = () => {
      c.beginPath(); c.moveTo(-w / 2, -h / 2 + archH);
      c.quadraticCurveTo(0, -h / 2 - archH * 0.65, w / 2, -h / 2 + archH);
      c.lineTo(w / 2, h / 2 - rBot); c.quadraticCurveTo(w / 2, h / 2, w / 2 - rBot, h / 2);
      c.lineTo(-w / 2 + rBot, h / 2); c.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - rBot); c.closePath();
    };
    cardPath(); c.fillStyle = '#18181D'; c.fill();
    c.shadowBlur = 0; c.shadowOffsetY = 0;
    c.save(); c.clip();
    const cardBg = c.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2);
    cardBg.addColorStop(0, '#22212B'); cardBg.addColorStop(1, '#131318');
    c.fillStyle = cardBg; c.fillRect(-w / 2, -h / 2 - 20, w, h + 40);

    const spineW = Math.round(w * 0.145), sx = w / 2 - spineW, seg1H = h * 0.44, seg2H = h * 0.38, seg3H = h - seg1H - seg2H;
    c.fillStyle = spine.top; c.fillRect(sx, -h / 2 - 20, spineW + 4, seg1H + 20);
    c.fillStyle = spine.mid; c.fillRect(sx, -h / 2 + seg1H, spineW + 4, seg2H);
    c.fillStyle = spine.bot; c.fillRect(sx, -h / 2 + seg1H + seg2H, spineW + 4, seg3H + 10);

    c.save(); c.translate(sx + spineW * 0.52, -h / 2 + seg1H * 0.54); c.rotate(Math.PI / 2);
    c.textAlign = 'center'; c.fillStyle = '#141416'; c.font = '900 18px "Plus Jakarta Sans", sans-serif'; c.fillText(`${stampLabel} RETRO`, 0, 6); c.restore();
    c.save(); c.translate(sx + spineW * 0.52, -h / 2 + seg1H + seg2H * 0.5); c.rotate(Math.PI / 2);
    c.textAlign = 'center'; c.fillStyle = '#18181A'; c.font = '700 12px "JetBrains Mono", monospace'; c.fillText(spine.rankLabel, 0, 4); c.restore();
    c.save(); c.translate(sx + spineW * 0.52, -h / 2 + seg1H + seg2H + seg3H * 0.5); c.rotate(Math.PI / 2);
    c.textAlign = 'center'; c.fillStyle = '#18181A'; c.font = '800 12px "JetBrains Mono", monospace'; c.fillText(`#0${rankIdx + 1}`, 0, 4); c.restore();

    const mainW = w - spineW, mainCenterX = -w / 2 + mainW / 2;
    const coverH = Math.round(h * 0.45), coverW = Math.round(coverH * 0.67), coverX = mainCenterX - coverW / 2, coverY = -h / 2 + 30, coverRad = 12;
    c.save(); c.shadowColor = 'rgba(0,0,0,0.55)'; c.shadowBlur = 16; c.shadowOffsetY = 8;
    roundRect(c, coverX, coverY, coverW, coverH, coverRad, '#111115', null); c.restore();

    c.save(); roundRect(c, coverX, coverY, coverW, coverH, coverRad); c.clip();
    if (book && book.coverImg) { drawImageCover(c, book.coverImg, coverX, coverY, coverW, coverH); }
    else {
      const [cTop, cBot] = (book && book.palette) || ['#3F3F46', '#18181B'];
      const cg = c.createLinearGradient(coverX, coverY, coverX + coverW, coverY + coverH); cg.addColorStop(0, cTop); cg.addColorStop(1, cBot);
      c.fillStyle = cg; c.fillRect(coverX, coverY, coverW, coverH);
      const crease = c.createLinearGradient(coverX, coverY, coverX + 12, coverY);
      crease.addColorStop(0, 'rgba(255,255,255,0.25)'); crease.addColorStop(0.45, 'rgba(0,0,0,0.35)'); crease.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = crease; c.fillRect(coverX, coverY, 12, coverH);
      c.strokeStyle = 'rgba(255,255,255,0.2)'; c.lineWidth = 1.2; c.strokeRect(coverX + 10, coverY + 10, coverW - 20, coverH - 20);
      c.textAlign = 'center'; c.fillStyle = '#F4F4F5';
      const covFont = Math.max(13, Math.round(coverW * 0.115));
      c.font = `800 ${covFont}px "Fraunces", Georgia, serif`;
      wrapText(c, book ? book.title : `Livro #${rankIdx + 1}`, mainCenterX + 2, coverY + coverH * 0.42, coverW - 24, covFont + 3, 4);
    }
    c.restore(); roundRect(c, coverX, coverY, coverW, coverH, coverRad, null, 'rgba(255,255,255,0.22)', 1.5);

    const textLeft = -w / 2 + 22, textMaxW = mainW - 38, titleY = coverY + coverH + 58;
    c.textAlign = 'left'; c.fillStyle = '#FFFFFF';
    const titleFontSize = w > 340 ? 32 : 27;
    c.font = `800 ${titleFontSize}px "Fraunces", Georgia, serif`;
    wrapText(c, book ? book.title : 'Sem registro', textLeft, titleY, textMaxW, titleFontSize + 3, 2);

    const footerTopY = h / 2 - 70;
    c.strokeStyle = 'rgba(255,255,255,0.22)'; c.lineWidth = 1.5;
    c.beginPath(); c.moveTo(textLeft, footerTopY - 18); c.lineTo(-w / 2 + mainW - 18, footerTopY - 18); c.stroke();

    const stats = !showStats || !book ? [] : [showStars && book.rating && ['NOTA', `${book.rating.toFixed(1)}★`], book.pages && ['PÁGINAS', book.pages.toLocaleString('pt-BR')]].filter(Boolean);
    if (stats.length) {
      c.fillStyle = '#A1A1AA'; c.font = '800 10px "JetBrains Mono", monospace';
      stats.forEach(([k], i) => c.fillText(k, textLeft + i * textMaxW * 0.44, footerTopY));
      c.fillStyle = '#FFFFFF'; c.font = `800 ${w > 340 ? 22 : 19}px "Plus Jakarta Sans", sans-serif`;
      stats.forEach(([, v], i) => c.fillText(v, textLeft + i * textMaxW * 0.44, footerTopY + 26));
    } else if (book) {
      c.fillStyle = '#A1A1AA'; c.font = '800 10px "JetBrains Mono", monospace';
      c.fillText(showStars && book.rating ? `NOTA ${book.rating.toFixed(1)}★` : 'AUTOR', textLeft, footerTopY);
      c.fillStyle = '#FFFFFF'; c.font = `700 ${w > 340 ? 18 : 16}px "Plus Jakarta Sans", sans-serif`;
      oneLine(c, book.author, textLeft, footerTopY + 24, textMaxW);
    }
    const sheen = c.createLinearGradient(-w / 2, -h / 2, w * 0.3, h * 0.3);
    sheen.addColorStop(0, 'rgba(255,255,255,0.08)'); sheen.addColorStop(0.5, 'rgba(255,255,255,0.01)'); sheen.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = sheen; c.fillRect(-w / 2, -h / 2 - 20, w, h + 40);
    c.restore(); cardPath(); c.strokeStyle = 'rgba(255,255,255,0.14)'; c.lineWidth = 2; c.stroke();
    c.restore();
  }
  // Com menos de 5 livros: só os cartões que existem, maiores. [x, y, escala, rotação] sobre o cartão de 392 x 520.
  const TOP_FEW_CARDS = {
    1: [[540, 858, 2, -0.03]],
    2: [[294, 604, 1.24, -0.042], [786, 1088, 1.24, 0.034]],
    3: [[540, 580, 1.14, -0.03], [300, 1155, 1, -0.025], [780, 1160, 1, 0.03]],
    4: [[300, 566, 1.05, -0.042], [780, 586, 1.05, 0.034], [300, 1144, 1.05, -0.025], [780, 1154, 1.05, 0.03]]
  };
  function drawTop5WrappedCards(c, s, mode, showStats, showStars) {
    const isMonthly = mode === 'monthly', monthName = MONTHS_PT[s.selectedMonth] || 'Mês';
    const stampYear = String(isMonthly ? (s.selectedYear && s.selectedYear !== 'all' ? s.selectedYear : s.heroStamp) : s.heroStamp);
    drawStylizedAtmosphere(c, 880);
    c.save(); c.textAlign = 'center';
    const badgeText = isMonthly ? `EDIÇÃO MENSAL • ${stampYear}` : `RETROSPECTIVA • ${stampYear}`;
    c.font = '800 19px "JetBrains Mono", monospace';
    const badgeW = c.measureText(badgeText).width + 48;
    roundRect(c, W / 2 - badgeW / 2, 114, badgeW, 38, 19, 'rgba(139, 92, 246, 0.22)', 'rgba(196, 181, 253, 0.35)', 1.5);
    c.fillStyle = '#DDD6FE'; c.fillText(badgeText, W / 2, 139);
    c.shadowColor = 'rgba(139, 92, 246, 0.45)'; c.shadowBlur = 24;
    c.fillStyle = '#ECE9FF'; c.font = '900 58px "Plus Jakarta Sans", sans-serif';
    c.fillText(isMonthly ? `Top Livros • ${monthName}` : 'Meus Top Livros', W / 2, 222);
    c.restore();

    const books = s.topBooks || [], fewCards = TOP_FEW_CARDS[books.length], rows = fewCards ? books.length : 5;
    const rowStep = { 1: 0, 2: 124, 3: 92, 4: 74 }[rows] || 61, panelH = fewCards && !showStats ? 130 + rowStep * (rows - 1) : 356, panelY = 1801 - panelH;
    if (fewCards) fewCards.forEach(([x, y, scale, rot], i) => {
      c.save(); c.translate(x, y + (panelY - 1445) / 2); c.scale(scale, scale);
      drawWrappedCollectorCard(c, { x: 0, y: 0, w: 392, h: 520, rot, rankIdx: i, book: books[i], stampLabel: stampYear, showStats, showStars });
      c.restore();
    });
    else {
      drawWrappedCollectorCard(c, { x: 340, y: 585, w: 392, h: 520, rot: -0.042, rankIdx: 0, book: books[0], stampLabel: stampYear, showStats, showStars });
      drawWrappedCollectorCard(c, { x: 748, y: 615, w: 376, h: 498, rot: 0.034, rankIdx: 1, book: books[1], stampLabel: stampYear, showStats, showStars });
      drawWrappedCollectorCard(c, { x: 238, y: 1150, w: 332, h: 460, rot: -0.025, rankIdx: 2, book: books[2], stampLabel: stampYear, showStats, showStars });
      drawWrappedCollectorCard(c, { x: 562, y: 1165, w: 332, h: 460, rot: 0.02, rankIdx: 3, book: books[3], stampLabel: stampYear, showStats, showStars });
      drawWrappedCollectorCard(c, { x: 878, y: 1180, w: 326, h: 448, rot: 0.03, rankIdx: 4, book: books[4], stampLabel: stampYear, showStats, showStars });
    }

    const panelX = 72, panelW = W - 144;
    c.save();
    roundRect(c, panelX, panelY, panelW, panelH, 24, 'rgba(17, 15, 31, 0.62)', 'rgba(167, 139, 250, 0.2)', 1.5);
    const listStartY = fewCards ? panelY + panelH / 2 + 11 - rowStep * (rows - 1) / 2 : panelY + 62, numX = panelX + 54, titleX = numX + 26, maxTitleW = showStats ? 495 : panelW - 120;
    for (let i = 0; i < rows; i++) {
      const bk = books[i], ry = listStartY + i * rowStep;
      c.textAlign = 'right'; c.fillStyle = i === 0 ? '#C4B5FD' : '#8E88BA'; c.font = '800 28px "JetBrains Mono", monospace';
      c.fillText(String(i + 1), numX, ry);
      c.textAlign = 'left'; c.fillStyle = i === 0 ? '#FFFFFF' : '#D6D1FC'; c.font = '800 29px "Plus Jakarta Sans", sans-serif';
      wrapText(c, bk ? bk.title : '—', titleX, ry, maxTitleW, 34, 1);
    }
    if (showStats) {
      const dividerX = panelX + 615;
      c.strokeStyle = 'rgba(167, 139, 250, 0.22)'; c.lineWidth = 1.5;
      c.beginPath(); c.moveTo(dividerX, panelY + 34); c.lineTo(dividerX, panelY + panelH - 34); c.stroke();
      const statX = dividerX + 36; c.textAlign = 'left';
      c.fillStyle = '#A78BFA'; c.font = '800 16px "JetBrains Mono", monospace'; c.fillText(s.totalBooks === 1 ? 'LIVRO LIDO' : 'LIVROS LIDOS', statX, panelY + 76);
      c.fillStyle = '#FFFFFF'; c.font = '900 66px "Plus Jakarta Sans", sans-serif'; c.fillText(String(s.totalBooks || 0), statX, panelY + 146);
      c.strokeStyle = 'rgba(167, 139, 250, 0.16)'; c.beginPath(); c.moveTo(statX, panelY + 178); c.lineTo(panelX + panelW - 32, panelY + 178); c.stroke();
      c.fillStyle = '#7DD3FC'; c.font = '800 16px "JetBrains Mono", monospace'; const f2 = s.totalPages ? { label: 'Páginas lidas', value: s.totalPages.toLocaleString('pt-BR') } : factPicker(s)('rating', 'authors', 'genres');
      c.fillText(f2.label.toUpperCase(), statX, panelY + 220);
      c.fillStyle = '#FFFFFF'; fitText(c, f2.value, statX, panelY + 286, panelX + panelW - 32 - statX, 54, '"Plus Jakarta Sans", sans-serif', '900');
    }
    c.restore();

    c.save();
    const vig = c.createRadialGradient(W / 2, H / 2, 440, W / 2, H / 2, 1200);
    vig.addColorStop(0, 'rgba(0,0,0,0)'); vig.addColorStop(1, 'rgba(6, 5, 14, 0.55)');
    c.fillStyle = vig; c.fillRect(0, 0, W, H); c.restore();
    c.save(); c.textAlign = 'left'; c.fillStyle = 'rgba(214, 209, 252, 0.78)'; c.font = '700 22px "JetBrains Mono", monospace';
    const footLeft = s.readerName ? `${s.readerName.toUpperCase()} • ${stampYear}` : (isMonthly ? `${monthName.toUpperCase()} • ${stampYear}` : `EDIÇÃO ANUAL • ${stampYear}`);
    if (s.readerName) drawSignFooter(c, footLeft, 72, H - 52, 34, false); else c.fillText(footLeft, 72, H - 52);
    drawRetroBookBrandRight(c, W - 72, H - 50); c.restore();
    c.save(); c.globalAlpha = 0.24; c.fillStyle = c.createPattern(grainCanvas, 'repeat'); c.fillRect(0, 0, W, H); c.restore();
  }

  // TEMPLATE INDIVIDUAL 01: CARD HOLOGRÁFICO
  function drawSingleBookWrappedCard(c, s, showStats, showStars) {
    const book = s.singleBook, rm = getSingleReadingMetrics(book), f = singleFacts(book, showStats);
    drawStylizedAtmosphere(c, 990);
    c.save(); c.textAlign = 'center';
    const badgeText = (f.best || (f.read ? '' : f.from && `Comecei em ${f.from}`)).toUpperCase();
    if (badgeText) {
      c.font = '800 19px "JetBrains Mono", monospace';
      const badgeW = c.measureText(badgeText).width + 48;
      roundRect(c, W / 2 - badgeW / 2, 128, badgeW, 38, 19, 'rgba(139, 92, 246, 0.22)', 'rgba(196, 181, 253, 0.35)', 1.5);
      c.fillStyle = '#DDD6FE'; c.fillText(badgeText, W / 2, 153);
    }
    c.shadowColor = 'rgba(139, 92, 246, 0.45)'; c.shadowBlur = 24;
    c.fillStyle = '#ECE9FF'; c.font = '900 54px "Plus Jakarta Sans", sans-serif';
    c.fillText(rm.isReading ? 'Leitura em Andamento' : 'Livro Concluído', W / 2, 236);
    c.restore();

    const cw = 820, ch = 1235, cx = W / 2, cy = 995, rot = -0.058, rTL = 250, rOther = 34;
    c.save(); c.translate(cx, cy); c.rotate(rot);
    c.shadowColor = 'rgba(5, 4, 14, 0.78)'; c.shadowBlur = 55; c.shadowOffsetY = 26;
    asymmetricCardPath(c, -cw / 2, -ch / 2, cw, ch, rTL, rOther);
    c.fillStyle = '#4F46E5'; c.fill();
    c.shadowBlur = 0; c.shadowOffsetY = 0;

    c.save(); c.clip();
    const holoBase = c.createLinearGradient(-cw / 2, -ch / 2, cw * 0.42, ch * 0.52);
    holoBase.addColorStop(0.00, '#F6C68E'); holoBase.addColorStop(0.24, '#C8D8F8'); holoBase.addColorStop(0.48, '#7A79EC');
    holoBase.addColorStop(0.76, '#4338CA'); holoBase.addColorStop(1.00, '#69A8D8');
    c.fillStyle = holoBase; c.fillRect(-cw / 2, -ch / 2, cw, ch);
    const topAura = c.createRadialGradient(-cw * 0.16, -ch * 0.28, 40, -cw * 0.12, -ch * 0.24, 480);
    topAura.addColorStop(0, 'rgba(254, 215, 170, 0.72)'); topAura.addColorStop(0.55, 'rgba(221, 214, 254, 0.24)'); topAura.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = topAura; c.fillRect(-cw / 2, -ch / 2, cw, ch);
    const botAura = c.createRadialGradient(cw * 0.35, ch * 0.45, 30, cw * 0.35, ch * 0.45, 420);
    botAura.addColorStop(0, 'rgba(134, 239, 172, 0.32)'); botAura.addColorStop(0.6, 'rgba(56, 189, 248, 0.16)'); botAura.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = botAura; c.fillRect(-cw / 2, -ch / 2, cw, ch);

    [[-260,260,3.2],[-220,310,2.2],[-180,240,2.8],[-290,340,2.5],[-140,360,3.5],[-90,290,2.0],[-240,410,2.6],[-40,340,3.0],[60,310,2.4],[120,375,3.2],[-310,180,2.2],[170,250,2.6],[-195,175,2.0],[20,390,2.5],[-110,435,3.0],[190,330,2.2]].forEach(([dx, dy, dr]) => {
      c.fillStyle = 'rgba(255,255,255,0.42)'; c.beginPath(); c.arc(dx, dy, dr, 0, Math.PI * 2); c.fill();
    });

    const spineW = 118, spineX = cw / 2 - spineW;
    const spineGrad = c.createLinearGradient(spineX, -ch / 2, cw / 2, ch / 2);
    spineGrad.addColorStop(0, 'rgba(255,255,255,0.34)'); spineGrad.addColorStop(0.5, 'rgba(255,255,255,0.20)'); spineGrad.addColorStop(1, 'rgba(255,255,255,0.28)');
    c.fillStyle = spineGrad; c.fillRect(spineX, -ch / 2, spineW, ch);
    c.strokeStyle = 'rgba(255,255,255,0.25)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(spineX, -ch / 2); c.lineTo(spineX, ch / 2); c.stroke();

    const spineCenterX = spineX + spineW / 2;
    drawMiniBookBadge(c, spineCenterX, -ch / 2 + 86, 52, '#14131D');
    c.save(); c.translate(spineCenterX, -ch / 2 + 150); c.rotate(Math.PI / 2); c.textAlign = 'left';
    c.fillStyle = '#14131D'; c.font = '900 42px "Plus Jakarta Sans", sans-serif'; c.fillText(f.read ? (f.year ? `LIDO EM ${f.year}` : 'LIDO') : 'LENDO AGORA', 0, 14); c.restore();
    if (book.genreResolved) {
      c.save(); c.translate(spineCenterX, ch / 2 - 54); c.rotate(Math.PI / 2); c.textAlign = 'right';
      c.fillStyle = 'rgba(20,19,29,0.78)'; c.font = '800 22px "JetBrains Mono", monospace'; oneLine(c, book.genreResolved.toUpperCase(), 0, 8, 520); c.restore();
    }

    const mainW = cw - spineW, leftPad = -cw / 2 + 54, rightEdge = -cw / 2 + mainW - 44, coverBoxW = rightEdge - leftPad, coverBoxH = 510;
    const coverBoxX = leftPad, coverBoxY = -ch / 2 + 54, coverRTL = Math.max(80, rTL - 54), coverROther = 26;
    drawAsymmetricBookCover(c, coverBoxX, coverBoxY, coverBoxW, coverBoxH, coverRTL, coverROther, book);

    const contentMaxW = coverBoxW, facts = takeFacts(f, 4, 'genero', 'inicio'), two = facts.length > 2, ruleY = ch / 2 - (two ? 276 : 180), titleStartY = coverBoxY + coverBoxH + 90;
    c.textAlign = 'left'; c.fillStyle = '#FFFFFF';
    const usedTitleH = fullTitle(c, book.title, leftPad, titleStartY, contentMaxW, 54, 3, '"Fraunces", Georgia, serif', '900', 36);
    const authorY = titleStartY + usedTitleH - 4;
    c.fillStyle = 'rgba(244,243,255,0.92)'; c.font = '700 28px "Plus Jakarta Sans", sans-serif';
    oneLine(c, book.author, leftPad, authorY, contentMaxW);
    if (showStars && f.read) drawStarRow(c, book.rating, leftPad, authorY + 46, 32, '#FDE047', 'rgba(255,255,255,0.28)');
    if (!f.read) {
      c.fillStyle = 'rgba(255,255,255,0.92)'; c.font = '800 20px "JetBrains Mono", monospace';
      drawCleanText(c, `${rm.pct}% DO LIVRO`, leftPad, ruleY - 36);
      drawCanvasProgressBar(c, leftPad, ruleY - 22, contentMaxW, 14, rm.pct, 'rgba(255,255,255,0.24)', '#FDE047');
    } else { c.strokeStyle = 'rgba(255,255,255,0.55)'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(leftPad, ruleY + 6); c.lineTo(rightEdge, ruleY + 6); c.stroke(); }
    const half = (contentMaxW - 24) / 2;
    facts.forEach((x, i) => {
      const fx = leftPad + (i % 2) * (half + 24), fy = ruleY + 46 + Math.floor(i / 2) * 112, fw = i === facts.length - 1 && i % 2 === 0 ? contentMaxW : half;
      c.fillStyle = 'rgba(255,255,255,0.88)'; c.font = '800 20px "JetBrains Mono", monospace'; oneLine(c, x.k.toUpperCase(), fx, fy, fw);
      c.fillStyle = '#FFFFFF'; fitBox(c, x.v, fx, fy + 50, fw, 42, '"Plus Jakarta Sans", sans-serif', '900', { min: 24 });
    });
    const glassSheen = c.createLinearGradient(-cw / 2, -ch / 2, cw * 0.4, ch * 0.4);
    glassSheen.addColorStop(0, 'rgba(255,255,255,0.14)'); glassSheen.addColorStop(0.45, 'rgba(255,255,255,0.02)'); glassSheen.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = glassSheen; c.fillRect(-cw / 2, -ch / 2, cw, ch);
    c.restore(); asymmetricCardPath(c, -cw / 2, -ch / 2, cw, ch, rTL, rOther);
    c.strokeStyle = 'rgba(255,255,255,0.28)'; c.lineWidth = 2.5; c.stroke();
    c.restore();

    c.save();
    const vig = c.createRadialGradient(W / 2, H / 2, 460, W / 2, H / 2, 1220);
    vig.addColorStop(0, 'rgba(0,0,0,0)'); vig.addColorStop(1, 'rgba(6,5,14,0.52)');
    c.fillStyle = vig; c.fillRect(0, 0, W, H); c.restore();
    c.save(); c.textAlign = 'left'; c.fillStyle = 'rgba(214,209,252,0.78)'; c.font = '700 22px "JetBrains Mono", monospace';
    const footLeft = s.readerName ? `${s.readerName.toUpperCase()}${f.year ? ` • ${f.year}` : ''}` : 'RETROBOOKAPP.PAGES.DEV';
    if (s.readerName) drawSignFooter(c, footLeft, 72, H - 52, 34, false); else c.fillText(footLeft, 72, H - 52);
    drawRetroBookBrandRight(c, W - 72, H - 50); c.restore();
    c.save(); c.globalAlpha = 0.24; c.fillStyle = c.createPattern(grainCanvas, 'repeat'); c.fillRect(0, 0, W, H); c.restore();
  }
// TEMPLATE 3: EDITORIAL GRID
  function drawPill(c, text, x, y, h = 54, bg = '#BEBEBC', fg = '#0D0D0D', font = '500 26px "Inter", sans-serif', padX = 48) { text = globalThis.rbT ? rbT(text) : text;
    c.save(); c.font = font;
    const w = c.measureText(text).width + padX;
    roundRect(c, x, y, w, h, h / 2, bg, null, 0);
    c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle';
    drawCleanText(c, text, x + w / 2, y + h / 2 + 1);
    c.restore(); return w;
  }
  function drawSparkleBurstOriginalSize(c, cx, cy, rot = -0.18, sc = 1) {
    c.save(); c.translate(cx, cy); c.rotate(rot); c.scale(sc, sc);
    const spikes = [{ a: -Math.PI / 2, len: 230 }, { a: -0.52, len: 195 }, { a: 0.48, len: 165 }, { a: Math.PI / 2, len: 295 }, { a: Math.PI - 0.52, len: 225 }, { a: Math.PI + 0.45, len: 190 }];
    c.fillStyle = '#0D0D0D'; c.beginPath();
    const innerR = 34;
    for (let i = 0; i < spikes.length; i++) {
      const curr = spikes[i], next = spikes[(i + 1) % spikes.length];
      const tipX = Math.cos(curr.a) * curr.len, tipY = Math.sin(curr.a) * curr.len;
      let midA = (curr.a + next.a) / 2; if (next.a < curr.a) midA += Math.PI;
      const valX = Math.cos(midA) * innerR, valY = Math.sin(midA) * innerR;
      if (i === 0) c.moveTo(tipX, tipY); else c.lineTo(tipX, tipY);
      c.quadraticCurveTo(valX * 0.9, valY * 0.9, valX, valY);
    }
    c.closePath(); c.fill(); c.restore();
  }
  function drawHeroDisplayHeader(c, line1, line2, fontSize = 136, y1 = 84) {
    c.save(); c.fillStyle = '#0D0D0D'; c.font = `500 ${fontSize}px "Cormorant Garamond", Georgia, serif`;
    c.textAlign = 'left'; c.textBaseline = 'top';
    if ('letterSpacing' in c) c.letterSpacing = '-0.02em';
    drawCleanText(c, line1, 52, y1); drawCleanText(c, line2, 52, y1 + fontSize * 0.88);
    if ('letterSpacing' in c) c.letterSpacing = '0px';
    c.restore();
  }
  function drawBottomArchFooter(c, s) {
    const INK = '#0D0D0D';
    c.save(); c.fillStyle = INK;
    c.beginPath(); c.moveTo(0, 1920); c.lineTo(0, 1805);
    c.quadraticCurveTo(60, 1690, 210, 1690); c.lineTo(870, 1690);
    c.quadraticCurveTo(1020, 1690, 1080, 1805); c.lineTo(1080, 1920);
    c.closePath(); c.fill();

    const retroFont = 'italic 600 40px "Fraunces", Georgia, serif', bookFont = '700 40px "Plus Jakarta Sans", "Inter", sans-serif';
    c.font = retroFont; const wRetro = c.measureText('Retro').width;
    c.font = bookFont; const wBook = c.measureText('Book').width;
    const prefix = s.readerName ? `${s.readerName} • ` : '';
    c.font = '600 24px "JetBrains Mono", monospace';
    const wPre = prefix ? c.measureText(prefix).width : 0, wAv = signW(prefix, 38);
    const iconSize = 46, gap = 14, totalW = wAv + wPre + iconSize + gap + wRetro + wBook, centerY = 1808;
    let curX = (W - totalW) / 2;
    if (wAv) { drawSignAvatar(c, curX, centerY, 38); curX += wAv; }
    if (prefix) { c.textAlign = 'left'; c.textBaseline = 'middle'; c.font = '600 24px "JetBrains Mono", monospace'; c.fillStyle = 'rgba(244,244,242,0.7)'; drawCleanText(c, prefix, curX, centerY + 1); curX += wPre; }
    const sc = iconSize / 64;
    c.save(); c.translate(curX, centerY - iconSize / 2); c.scale(sc, sc);
    roundRect(c, 0, 0, 64, 64, 15, '#1D1D1B', 'rgba(244, 244, 242, 0.22)', 2.5);
    c.fillStyle = '#F4F4F2';
    c.beginPath(); c.moveTo(16, 18); c.bezierCurveTo(22, 18, 28, 20.5, 32, 25); c.bezierCurveTo(36, 20.5, 42, 18, 48, 18);
    c.lineTo(48, 46); c.bezierCurveTo(42, 46, 36, 48, 32, 52.5); c.bezierCurveTo(28, 48, 22, 46, 16, 46); c.closePath(); c.fill();
    c.strokeStyle = INK; c.lineWidth = 2.6; c.beginPath(); c.moveTo(32, 25); c.lineTo(32, 52.5); c.stroke();
    c.fillStyle = '#98C33E'; c.beginPath(); c.moveTo(39, 13); c.lineTo(47, 13); c.lineTo(47, 29); c.lineTo(43, 25.5); c.lineTo(39, 29); c.closePath(); c.fill();
    c.restore();

    const tx = curX + iconSize + gap;
    c.textAlign = 'left'; c.textBaseline = 'middle';
    c.font = retroFont; c.fillStyle = 'rgba(244, 244, 242, 0.82)'; drawCleanText(c, 'Retro', tx, centerY + 1);
    c.font = bookFont; c.fillStyle = '#F4F4F2'; drawCleanText(c, 'Book', tx + wRetro, centerY + 1);
    c.restore();
  }
  function drawMiniBookCover2x3(c, book, x, y, w, h) {
    const INK = '#0D0D0D';
    c.save(); roundRect(c, x, y, w, h, 10); c.clip();
    if (book && book.coverImg) { drawImageCover(c, book.coverImg, x, y, w, h); }
    else {
      const [c1, c2] = (book && book.palette) || ['#263147', '#131926'];
      const g = c.createLinearGradient(x, y, x + w, y + h); g.addColorStop(0, c1); g.addColorStop(1, c2);
      c.fillStyle = g; c.fillRect(x, y, w, h);
      c.fillStyle = 'rgba(255,255,255,0.14)'; c.fillRect(x, y, Math.max(8, w * 0.08), h);
      c.strokeStyle = 'rgba(255,255,255,0.28)'; c.lineWidth = 1.5; c.strokeRect(x + 12, y + 10, w - 20, h - 20);
      c.fillStyle = '#F4F4F2'; c.font = `700 ${Math.max(13, Math.round(w * 0.11))}px "Fraunces", Georgia, serif`;
      c.textAlign = 'center'; c.textBaseline = 'alphabetic';
      wrapText(c, book ? book.title : 'LIVRO', x + w / 2 + 3, y + h * 0.44, w - 24, Math.max(16, Math.round(w * 0.13)), 3);
    }
    c.restore(); roundRect(c, x, y, w, h, 10, null, INK, 3);
  }
  // Com poucos livros (até 2 no ano, até 3 no mês): uma caixa larga só com eles, em tamanho grande. bottomY = até onde dá para desenhar.
  function drawEditorialFewBooks(c, s, box, bottomY, line2, pills, showStats, showStars) {
    const INK = '#0D0D0D', MUTED = '#4F4F4D', books = s.topBooks, one = books.length === 1;
    const x = box.x + 30, right = box.x + box.w - 30, top = box.y + 152, areaH = bottomY - top;
    c.fillStyle = INK; c.font = '700 42px "Plus Jakarta Sans", "Inter", sans-serif';
    drawCleanText(c, one ? 'Livro' : 'Livros', x, box.y + 68); drawCleanText(c, line2, x, box.y + 114);
    let px = right;
    pills.forEach(t => { c.font = '500 26px "Inter", sans-serif'; px -= c.measureText(t).width + 48; drawPill(c, t, px, box.y + 34, 48, '#BEBEBC', INK); px -= 14; });
    if (one) {
      const bk = books[0], covH = Math.min(areaH, 780), covW = covH / 1.5, tx = x + covW + 36, tw = right - tx;
      drawMiniBookCover2x3(c, bk, x, top, covW, covH);
      let size = 44; c.fillStyle = INK;
      const setFont = () => { c.font = `700 ${size}px "Plus Jakarta Sans", "Inter", sans-serif`; };
      for (setFont(); size > 20 && bk.title.split(/\s+/).some(w => c.measureText(w).width > tw); setFont()) size -= 2; // palavra comprida não vaza da caixa
      let y = top + 40; y += wrapText(c, bk.title, tx, y, tw, Math.round(size * 1.18), 5) + 10;
      c.fillStyle = MUTED; c.font = '500 27px "Inter", sans-serif'; y += wrapText(c, bk.author, tx, y, tw, 33, 2) + 26;
      if (showStars && bk.rating) { drawStarRow(c, bk.rating, tx, y, 36, INK, 'rgba(13,13,13,0.2)', 'left'); y += 40; }
      if (showStats && bk.pages) { drawPill(c, `${bk.pages.toLocaleString('pt-BR')} págs`, tx, y, 50, '#BEBEBC', INK); y += 64; }
      if (bk.dateFormatted) drawPill(c, `lido em ${bk.dateFormatted.slice(0, 5)}`, tx, y, 50, '#BEBEBC', INK);
      return;
    }
    const colW = (right - x - 36 * (books.length - 1)) / books.length, covH = Math.min(areaH - 176, colW * 1.5), covW = covH / 1.5;
    books.forEach((bk, i) => {
      const bx = x + i * (colW + 36);
      drawMiniBookCover2x3(c, bk, bx, top, covW, covH);
      c.fillStyle = INK; c.font = '700 28px "Plus Jakarta Sans", "Inter", sans-serif';
      let y = top + covH + 42; y += wrapText(c, bk.title, bx, y, colW, 34, 2) + 4;
      c.fillStyle = MUTED; c.font = '500 23px "Inter", sans-serif';
      oneLine(c, showStats && bk.pages ? `${bk.author} • ${bk.pages.toLocaleString('pt-BR')} págs` : bk.author, bx, y, colW);
      if (showStars && bk.rating) drawStarRow(c, bk.rating, bx, y + 42, 26, INK, 'rgba(13,13,13,0.2)', 'left');
    });
  }
  function drawEditorialGrid(c, s, mode, showStats, showStars) {
    const BG_GREY = '#D2D2D0', PILL_GREY = '#BEBEBC', INK = '#0D0D0D', MUTED = '#4F4F4D';
    c.fillStyle = BG_GREY; c.fillRect(0, 0, W, H);
    const pad = 48, gap = 14, topY = 356, botY = 1770, few = mode !== 'individual' && s.topBooks.length > 0 && s.topBooks.length <= (mode === 'mensal' ? 3 : 2);

    if (mode === 'mensal') {
      drawHeroDisplayHeader(c, 'Leituras', 'do mês', 138, 82);
      const splitX = 534, splitY = few ? 1200 : 1072;
      const c1 = { x: pad, y: topY, w: splitX - pad - gap / 2, h: splitY - topY - gap / 2 };
      const c2 = { x: splitX + gap / 2, y: topY, w: W - pad - (splitX + gap / 2), h: splitY - topY - gap / 2 };
      const c3 = { x: pad, y: splitY + gap / 2, w: splitX - pad - gap / 2, h: botY - (splitY + gap / 2) };
      const c4 = { x: splitX + gap / 2, y: splitY + gap / 2, w: W - pad - (splitX + gap / 2), h: botY - (splitY + gap / 2) };
      if (few) c1.w = W - pad * 2;
      (few ? [c1, c3, c4] : [c1, c2, c3, c4]).forEach(box => roundRect(c, box.x, box.y, box.w, box.h, 30, BG_GREY, INK, 3.5));

      const periodPill = `${(MONTHS_SHORT[s.selectedMonth] || 'Geral').toUpperCase()} • ${s.selectedYear === 'all' ? 'GERAL' : s.selectedYear}`;
      let cx = c1.x + 30, cy = c1.y + 68;
      if (few) drawEditorialFewBooks(c, s, c1, c1.y + c1.h - 34, 'do Mês', s.readingNowCount ? [periodPill, `${s.readingNowCount} lendo`] : [periodPill], showStats, showStars);
      else {
        c.fillStyle = INK; c.font = '700 42px "Plus Jakarta Sans", "Inter", sans-serif';
        drawCleanText(c, 'Resumo', cx, cy); drawCleanText(c, 'Mensal', cx, cy + 46);
        drawPill(c, periodPill, cx, cy + 72, 48, PILL_GREY, INK);
        if (s.readingNowCount) drawPill(c, `${s.readingNowCount} lendo`, cx, cy + 134, 48, PILL_GREY, INK);
        const ly = cy + (s.readingNowCount ? 208 : 146); c.fillStyle = MUTED;
        fitList(c, s.topBooks.slice(0, 4).map(b => b.title), cx + 26, ly, c1.w - 72, c1.y + c1.h - 30 - ly, { size: 25, min: 22, gap: 30, family: '"Inter", sans-serif', weight: '400' })
          .forEach(y => { c.beginPath(); c.arc(cx + 8, y - 8, 4.5, 0, Math.PI * 2); c.fill(); });

        cx = c2.x + 30; cy = c2.y + 68;
        c.fillStyle = INK; c.font = '700 42px "Plus Jakarta Sans", "Inter", sans-serif';
        const [w1, ...w2] = favLabel(s).split(/ (?=favorit|meus|destaque)/); drawCleanText(c, w1, cx, cy); drawCleanText(c, w2.join(' '), cx, cy + 46);
        const feat = s.favoriteBook || s.longestBook, covW = 132, covH = 198, covY = cy + 72;
        if (feat) {
          drawMiniBookCover2x3(c, feat, cx, covY, covW, covH);
          c.fillStyle = INK; c.font = '700 24px "Plus Jakarta Sans", "Inter", sans-serif';
          const titleH = wrapText(c, feat.title, cx, covY + covH + 34, c2.w - 56, 29, 2), authY = covY + covH + 34 + titleH + 8;
          c.fillStyle = MUTED; c.font = '500 21px "Inter", sans-serif'; oneLine(c, feat.author, cx, authY, c2.w - 56);
          if (showStars) drawStarRow(c, feat.rating, cx, authY + 44, 24, INK, 'rgba(13,13,13,0.22)', 'left');
        }
      }

      const timed = timedBooks(s), byTime = showStats && timed.length > 1 && !repeats(s.topGenres); // cada livro de um gênero: a caixa ao lado mostra o tempo de cada um, e os gêneros vêm para cá
      const pick = factPicker(s, ...(showStats ? [] : NUM_FACTS), ...(byTime ? [] : ['genres'])), line = f => !f.value ? '' : `• ${f.label.toLowerCase()}: ${f.value}`;
      cx = c3.x + 30; cy = c3.y + 68;
      c.fillStyle = INK; c.font = '700 42px "Plus Jakarta Sans", "Inter", sans-serif';
      drawCleanText(c, 'Meu', cx, cy); drawCleanText(c, 'Ritmo', cx, cy + 46);
      if (showStats) {
        drawPill(c, `${s.totalBooks} ${s.totalBooks === 1 ? 'livro' : 'livros'}`, cx, cy + 76, 50, PILL_GREY, INK);
        if (s.totalPages) drawPill(c, `${s.totalPages.toLocaleString('pt-BR')} págs`, cx, cy + 140, 50, PILL_GREY, INK);
        c.fillStyle = MUTED; c.font = '500 24px "Inter", sans-serif';
        const ly = s.totalPages ? 236 : 172;
        fitList(c, [pick('genres', 'day', 'rating'), pick('best', 'fast', 'longest'), pick('streak', 'fast', 'avg')].map(line).filter(Boolean), cx, cy + ly - 22, c3.w - 56, 190, { size: 24, min: 21, gap: 12, family: '"Inter", sans-serif', weight: '500' });
      } else {
        drawPill(c, (MONTHS_PT[s.selectedMonth] || 'leituras').toLowerCase(), cx, cy + 76, 50, PILL_GREY, INK);
        c.fillStyle = MUTED;
        fitList(c, [pick('day', 'longest', 'authors'), pick('author', 'authors', 'longest')].map(line).filter(Boolean), cx, cy + 154, c3.w - 56, 200, { size: 25, min: 22, gap: 14, family: '"Inter", sans-serif', weight: '500' });
      }

      cx = c4.x + 30; cy = c4.y + 68;
      c.fillStyle = INK; c.font = '700 42px "Plus Jakarta Sans", "Inter", sans-serif';
      if (byTime) {
        drawCleanText(c, 'Tempo de', cx, cy); drawCleanText(c, 'Leitura', cx, cy + 46);
        const ts = timed.slice(0, 4), widest = Math.max(...ts.map(x => x.days));
        let y = cy + 104;
        ts.forEach(x => {
          const tag = daysTag(x.b); c.fillStyle = INK; c.font = '600 24px "Inter", sans-serif'; const lines = cutLines(c, x.b.title, c4.w - 160, 2); lines.forEach((l, i) => drawCleanText(c, l, cx, y + i * 28));
          c.fillStyle = MUTED; c.font = '700 22px "JetBrains Mono", monospace'; c.save(); c.textAlign = 'right'; drawCleanText(c, tag, c4.x + c4.w - 30, y); c.restore(); y += (lines.length - 1) * 28;
          roundRect(c, cx, y + 14, c4.w - 60, 12, 6, PILL_GREY); roundRect(c, cx, y + 14, Math.max(12, (c4.w - 60) * x.days / widest), 12, 6, INK); y += 66;
        });
      } else {
      const byGenre = s.topGenres.length > 0, ranked = byGenre ? s.topGenres : s.topAuthors; // sem gênero conhecido, a caixa fala dos autores
      drawCleanText(c, byGenre ? 'Gêneros' : 'Autores', cx, cy); drawCleanText(c, 'Lidos', cx, cy + 46);
      const first = byGenre ? s.facts.genre : s.facts.author, total = `${ranked.length} ${byGenre ? (ranked.length === 1 ? 'gênero' : 'gêneros') : (ranked.length === 1 ? 'autor' : 'autores')}`;
      const topTxt = first ? `mais lido: ${first.value.toLowerCase()}` : total;
      let pf = 26; for (; pf > 16; pf--) { c.font = `500 ${pf}px "Inter", sans-serif`; if (c.measureText(topTxt).width + 48 <= c4.w - 56) break; }
      drawPill(c, topTxt, cx, cy + 76, 50, PILL_GREY, INK, `500 ${pf}px "Inter", sans-serif`);
      let gy = cy + 172;
      ranked.slice(0, 3).forEach(g => {
        c.fillStyle = INK; fitText(c, `• ${g.name}`, cx, gy, c4.w - 170, 24, '"Inter", sans-serif', '600');
        if (showStats) { c.fillStyle = MUTED; c.font = '700 20px "JetBrains Mono", monospace'; c.save(); c.textAlign = 'right'; drawCleanText(c, `${g.count} ${g.count === 1 ? 'livro' : 'livros'}`, c4.x + c4.w - 30, gy); c.restore(); }
        gy += 46;
      });
      }
      if (!byTime) drawSparkleBurstOriginalSize(c, c4.x + c4.w - 122, c4.y + c4.h - 118, -0.18, few ? 0.5 : 0.72);
    } else if (mode === 'anual') {
      drawHeroDisplayHeader(c, 'Retrospectiva', 'anual', 134, 84);
      const midY = few ? 660 : 892, splitX = 560, dated = s.readBooks.some(b => b.year !== null); // sem datas não há trimestre: a caixa mostra os autores
      const topCard = { x: pad, y: topY, w: W - pad * 2, h: midY - topY - gap / 2 };
      const leftCard = { x: pad, y: midY + gap / 2, w: splitX - pad - gap / 2, h: botY - (midY + gap / 2) };
      const rightCard = { x: splitX + gap / 2, y: midY + gap / 2, w: W - pad - (splitX + gap / 2), h: botY - (midY + gap / 2) };
      if (few) leftCard.w = topCard.w;
      (few ? [topCard, leftCard] : [topCard, leftCard, rightCard]).forEach(box => roundRect(c, box.x, box.y, box.w, box.h, 30, BG_GREY, INK, 3.5));

      let cx = topCard.x + 34, cy = topCard.y + 66;
      c.fillStyle = INK; c.font = '700 44px "Plus Jakarta Sans", "Inter", sans-serif';
      drawCleanText(c, 'Balanço Literário', cx, cy);
      const w1 = drawPill(c, `ANO • ${s.heroStamp === 'BOOK' ? 'GERAL' : s.heroStamp}`, cx, cy + 26, 48, PILL_GREY, INK);
      const pick = factPicker(s, ...(showStats ? [] : NUM_FACTS)), fG = pick.only('genres', 'authors') || pick('rating');
      const tagOf = n => fG.id === 'authors' && s.topAuthors.length > 1 ? `${fG.value} autores` : fG.list ? `${!repeats(s.topGenres) || fG.list.length === 1 ? '' : n > 1 ? 'mais lidos: ' : 'mais lido: '}${fG.list.slice(0, n).join(', ').toLowerCase()}` : fG.value.toLowerCase();
      let tn = 3, tf = 26; c.font = '500 23px "Inter", sans-serif'; const tagW = topCard.w - 130 - w1; while (tn > 1 && c.measureText(tagOf(tn)).width > tagW) tn--;
      const tagTxt = tagOf(tn); for (; tf > 18; tf--) { c.font = `500 ${tf}px "Inter", sans-serif`; if (c.measureText(tagTxt).width <= tagW) break; }
      drawPill(c, tagTxt, cx + w1 + 14, cy + 26, 48, PILL_GREY, INK, `500 ${tf}px "Inter", sans-serif`);

      if (showStats) {
        const alt = () => { const f = pick.only('rating', 'month', 'authors', 'genres'); return f && { num: f.value, lbl: f.label.toLowerCase() }; };
        const stats = [{ num: String(s.totalBooks), lbl: s.totalBooks === 1 ? 'livro lido' : 'livros lidos' }, s.totalPages ? { num: s.totalPages.toLocaleString('pt-BR'), lbl: 'páginas lidas' } : alt(), s.avgPages && s.totalBooks > 1 ? { num: String(s.avgPages), lbl: 'páginas por livro' } : alt()].filter(Boolean);
        const colW = (topCard.w - 68) / 3;
        stats.forEach((st, idx) => {
          const sx = cx + idx * colW, sy = cy + 162;
          c.fillStyle = INK; fitText(c, st.num, sx, sy, colW - 24, 58, '"Plus Jakarta Sans", "Inter", sans-serif', '800');
          c.fillStyle = MUTED; c.font = '500 24px "Inter", sans-serif'; drawCleanText(c, st.lbl, sx, sy + 36);
        });
        if (!few) {
          c.strokeStyle = 'rgba(13,13,13,0.16)'; c.lineWidth = 2; c.beginPath(); c.moveTo(cx, cy + 238); c.lineTo(topCard.x + topCard.w - 34, cy + 238); c.stroke();
          const rows = [pick('month', 'rating'), pick('author', 'longest'), pick('fast', 'longest'), pick('streak', 'best', 'rating')].filter(f => f.value), vf = n => `700 ${n}px "Plus Jakarta Sans", "Inter", sans-serif`, vw = topCard.w - 300;
          let vz = 27; for (c.font = vf(vz); vz > 23 && rows.some(f => c.measureText(f.value).width > vw); c.font = vf(vz)) vz--; // as quatro linhas com a mesma letra
          rows.forEach((f, i) => {
            const y = cy + 288 + i * 46; c.fillStyle = MUTED; c.font = '500 25px "Inter", sans-serif'; drawCleanText(c, f.label, cx, y);
            c.save(); c.textAlign = 'right'; c.fillStyle = INK; c.font = vf(vz); drawCleanText(c, cutLines(c, f.value, vw, 1)[0], topCard.x + topCard.w - 34, y); c.restore();
          });
        }
      } else {
        const lines = [pick('author', 'longest', 'authors'), pick('longest', 'rating', 'month', 'avg')];
        c.fillStyle = MUTED; lines.forEach((f, i) => f.value && fitText(c, `• ${f.label}: ${f.value}`, cx, cy + 144 + i * 46, topCard.w - 68, 27, '"Inter", sans-serif', '500'));
      }

      if (few) drawEditorialFewBooks(c, s, leftCard, 1650, 'do Ano', [], showStats, showStars);
      else {
        cx = leftCard.x + 30; cy = leftCard.y + 64;
        c.fillStyle = INK; c.font = '700 42px "Plus Jakarta Sans", "Inter", sans-serif';
        drawCleanText(c, s.avgRating ? 'Favoritos' : 'Destaques', cx, cy); drawCleanText(c, 'do Ano', cx, cy + 46);
        let by = cy + 88;
        s.topBooks.slice(0, 3).forEach((bk, i) => {
          drawMiniBookCover2x3(c, bk, cx, by, 80, 120);
          const tx = cx + 98;
          const tied = s.topBooks.filter(b => !b.top && b.rating === bk.rating).length > 1 && !bk.top; // empate na nota não tem primeiro lugar
          const tag = tied ? daysTag(bk) : `#0${i + 1}`; if (tag && (showStats || !tied)) drawPill(c, tag, tx, by, 34, PILL_GREY, INK, '700 18px "JetBrains Mono", monospace');
          c.fillStyle = INK; c.font = '700 22px "Plus Jakarta Sans", "Inter", sans-serif';
          const bTitleH = wrapText(c, bk.title, tx, by + 62, leftCard.w - 140, 26, 2);
          if (showStars) drawStarRow(c, bk.rating, tx, by + 62 + bTitleH + 16, 19, INK, 'rgba(13,13,13,0.2)', 'left');
          by += 176;
        });

        cx = rightCard.x + 30; cy = rightCard.y + 64;
        c.fillStyle = INK; c.font = '700 42px "Plus Jakarta Sans", "Inter", sans-serif';
        drawCleanText(c, dated ? 'Meu ano' : 'Autores', cx, cy); drawCleanText(c, dated ? 'em 4 partes' : 'Lidos', cx, cy + 46);
        let qy = cy + 98;
        (dated ? s.quarters : s.topAuthors.slice(0, 4).map(a => ({ q: a.name, count: a.count, info: `${a.count} ${a.count === 1 ? 'livro' : 'livros'}` }))).forEach(qt => {
          drawPill(c, qt.q, cx, qy, 44, PILL_GREY, INK, '600 21px "JetBrains Mono", monospace');
          c.fillStyle = MUTED; c.font = '500 23px "Inter", sans-serif';
          drawCleanText(c, showStats ? `• ${qt.info}` : `• ${qt.count} ${qt.count === 1 ? 'leitura' : 'leituras'}`, cx + 6, qy + 76);
          qy += 120;
        });
      }
      if (few) drawSparkleBurstOriginalSize(c, W - 78, 135, -0.24); // no alto, para não cobrir os livros
      else drawSparkleBurstOriginalSize(c, rightCard.x + rightCard.w - 92, rightCard.y + rightCard.h - 140, 0.14);
    } else {
      const bk = s.singleBook, rm = getSingleReadingMetrics(bk), f = singleFacts(bk, showStats);
      drawHeroDisplayHeader(c, rm.isReading ? 'Leitura' : 'Diário de', rm.isReading ? 'em curso' : 'leitura', 138, 82);
      const midY = 1142, splitX = 486;
      const coverCard = { x: pad, y: topY, w: splitX - pad - gap / 2, h: midY - topY - gap / 2 };
      const metaCard = { x: splitX + gap / 2, y: topY, w: W - pad - (splitX + gap / 2), h: midY - topY - gap / 2 };
      const specCard = { x: pad, y: midY + gap / 2, w: W - pad * 2, h: botY - (midY + gap / 2) };
      [coverCard, metaCard, specCard].forEach(box => roundRect(c, box.x, box.y, box.w, box.h, 30, BG_GREY, INK, 3.5));

      const covW = 372, covH = 558;
      drawMiniBookCover2x3(c, bk, coverCard.x + (coverCard.w - covW) / 2, coverCard.y + (coverCard.h - covH) / 2, covW, covH);

      const cx = metaCard.x + 34, mw = metaCard.w - 68, mb = metaCard.y + metaCard.h; let cy = metaCard.y + 72;
      c.fillStyle = INK; const usedH = fullTitle(c, bk.title, cx, cy, mw, 44, 4, '"Plus Jakarta Sans", "Inter", sans-serif', '700', 30), authorY = cy + usedH + 4;
      c.fillStyle = MUTED; c.font = '500 27px "Inter", sans-serif'; oneLine(c, bk.author, cx, authorY, mw);
      let py = authorY + 42;
      if (bk.genreResolved) { drawPill(c, bk.genreResolved.toLowerCase(), cx, py, 48, PILL_GREY, INK); py += 48; }
      if (showStars && f.read) drawStarRow(c, bk.rating, cx, py + 62, 34, INK, 'rgba(13,13,13,0.2)', 'left');
      if (!f.read) {
        c.fillStyle = INK; c.font = '700 104px "Plus Jakarta Sans", "Inter", sans-serif'; const pt = `${rm.pct}%`, pw = c.measureText(pt).width; drawCleanText(c, pt, cx - 4, mb - 86);
        c.fillStyle = MUTED; c.font = '500 27px "Inter", sans-serif'; drawCleanText(c, 'do livro', cx + pw + 12, mb - 86);
        drawCanvasProgressBar(c, cx, mb - 54, mw, 18, rm.pct, PILL_GREY, INK, INK, 2);
      } else if (f.best) {
        c.strokeStyle = 'rgba(13,13,13,0.16)'; c.lineWidth = 2; c.beginPath(); c.moveTo(cx, mb - 152); c.lineTo(cx + mw, mb - 152); c.stroke();
        c.fillStyle = INK; fullTitle(c, f.best, cx, mb - 96, mw, 36, 2, '"Plus Jakarta Sans", "Inter", sans-serif', '700');
      }

      // A ficha: até quatro números grandes, dois por linha, centralizados até a curva preta do rodapé.
      const facts = takeFacts(f, 4, 'genero'), rows = Math.ceil(facts.length / 2), sx = specCard.x + 36, half = (specCard.w - 72 - 36) / 2, step = 184;
      c.fillStyle = INK; c.font = '700 42px "Plus Jakarta Sans", "Inter", sans-serif'; drawCleanText(c, 'Ficha da leitura', sx, specCard.y + 72);
      const y0 = specCard.y + 96 + (1690 - specCard.y - 96 - rows * step) / 2 + 44;
      facts.forEach((x, i) => {
        const fx = sx + (i % 2) * (half + 36), fy = y0 + Math.floor(i / 2) * step, fw = i === facts.length - 1 && i % 2 === 0 ? half * 2 + 36 : half;
        c.fillStyle = MUTED; c.font = '600 24px "JetBrains Mono", monospace'; drawCleanText(c, x.k.toLowerCase(), fx, fy);
        c.fillStyle = INK; fitBox(c, x.v, fx, fy + (facts.length > 1 ? 72 : 118), fw, facts.length > 1 ? 62 : 120, '"Plus Jakarta Sans", "Inter", sans-serif', '700', { min: 36, multi: 44 });
      });
      drawSparkleBurstOriginalSize(c, W - 78, 135, -0.24);
    }
    drawBottomArchFooter(c, s);
  }

  // TEMPLATE INDIVIDUAL 02: DIÁRIO LAB
  function drawSingleLabClipboard(c, s, showStats, showStars) {
    const b = s.singleBook, rm = getSingleReadingMetrics(b), INK = '#161616';
    const f = singleFacts(b, showStats);
    const rad = c.createRadialGradient(W * 0.48, H * 0.36, 90, W * 0.5, H * 0.45, 1180);
    rad.addColorStop(0, '#FFD88A'); rad.addColorStop(0.32, '#FBB448'); rad.addColorStop(0.68, '#F28E1C'); rad.addColorStop(1, '#DF740C');
    c.fillStyle = rad; c.fillRect(0, 0, W, H);
    c.save(); c.fillStyle = 'rgba(130, 55, 0, 0.06)';
    for (let y = 30; y < H; y += 34) for (let x = 30; x < W; x += 34) { c.beginPath(); c.arc(x, y, 2.2, 0, Math.PI * 2); c.fill(); }
    c.restore();

    c.save(); c.translate(W / 2, H / 2 + 28); c.rotate(-0.022);
    c.save(); c.translate(22, -26); c.rotate(0.015);
    c.fillStyle = '#E8D9B5'; c.strokeStyle = INK; c.lineWidth = 4.5; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(-430, -680); c.lineTo(15, -680); c.quadraticCurveTo(35, -680, 52, -708);
    c.lineTo(74, -742); c.quadraticCurveTo(88, -760, 115, -760); c.lineTo(395, -760);
    c.quadraticCurveTo(425, -760, 425, -728); c.lineTo(425, 680); c.quadraticCurveTo(425, 710, 395, 710);
    c.lineTo(-430, 710); c.quadraticCurveTo(-460, 710, -460, 680); c.lineTo(-460, -650);
    c.quadraticCurveTo(-460, -680, -430, -680); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = INK; c.font = '700 24px "Silkscreen", "JetBrains Mono", monospace'; c.textAlign = 'center';
    drawCleanText(c, 'RETROBOOK', 242, -706); c.restore();

    roundRect(c, -445, -672, 916, 1432, 34, 'rgba(22,22,22,0.28)', null, 0);
    roundRect(c, -458, -688, 916, 1432, 34, '#98C33E', INK, 5);
    c.save(); c.translate(-424, 15); c.rotate(-Math.PI / 2);
    c.fillStyle = INK; c.font = '700 20px "Silkscreen", "JetBrains Mono", monospace'; c.textAlign = 'center';
    drawCleanText(c, 'RETROBOOK LEITURAS', 0, 0); c.restore();

    roundRect(c, -384, -604, 782, 1272, 20, '#FBF7EC', INK, 4.5);
    c.save(); c.beginPath(); roundRect(c, -380, -600, 774, 1264, 18); c.clip();
    c.strokeStyle = 'rgba(130, 165, 195, 0.22)'; c.lineWidth = 1.5;
    for (let gx = -360; gx <= 380; gx += 36) { c.beginPath(); c.moveTo(gx, -595); c.lineTo(gx, 660); c.stroke(); }
    for (let gy = -576; gy <= 660; gy += 36) { c.beginPath(); c.moveTo(-380, gy); c.lineTo(395, gy); c.stroke(); }
    c.restore();

    c.save(); c.translate(0, -665);
    roundRect(c, -42, -55, 120, 74, 14, INK, INK, 4);
    c.fillStyle = '#F26457'; c.strokeStyle = INK; c.lineWidth = 4.5;
    c.beginPath(); c.moveTo(-48, -14); c.lineTo(-26, -54); c.quadraticCurveTo(0, -68, 26, -54);
    c.lineTo(48, -14); c.lineTo(106, -4); c.quadraticCurveTo(122, 0, 122, 18); c.lineTo(122, 34);
    c.quadraticCurveTo(122, 46, 108, 46); c.lineTo(-108, 46); c.quadraticCurveTo(-122, 46, -122, 34);
    c.lineTo(-122, 18); c.quadraticCurveTo(-122, 0, -106, -4); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = '#FBB448'; c.beginPath(); c.arc(0, -34, 11, 0, Math.PI * 2); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(-98, 22); c.lineTo(98, 22); c.stroke();
    c.restore(); c.restore();

    c.save(); c.translate(548, 535); c.rotate(-0.022);
    c.strokeStyle = '#F28B82'; c.lineWidth = 2.5;
    c.beginPath(); c.moveTo(-336, -112); c.lineTo(352, -112); c.moveTo(-336, -32); c.lineTo(352, -32); c.stroke();
    c.fillStyle = INK; c.font = '800 36px "Plus Jakarta Sans", sans-serif'; c.textAlign = 'center';
    drawCleanText(c, 'DIÁRIO DE LEITURA', 8, -58);
    c.restore();

    c.save(); c.translate(310, 818); c.rotate(-0.048);
    const cardW = 316, cardH = 468, covW = 250, covH = 375, covX = -covW / 2, covY = -cardH / 2 + 24;
    roundRect(c, -cardW / 2 + 12, -cardH / 2 + 14, cardW, cardH, 16, 'rgba(22,22,22,0.25)', null, 0);
    roundRect(c, -cardW / 2, -cardH / 2, cardW, cardH, 16, '#FFFDF7', INK, 4.5);
    c.save(); roundRect(c, covX, covY, covW, covH, 10); c.clip();
    if (b.coverImg) { drawImageCover(c, b.coverImg, covX, covY, covW, covH); }
    else {
      const [cTop, cBot] = b.palette || ['#2F3E75', '#172042'];
      const grad = c.createLinearGradient(covX, covY, covX + covW, covY + covH); grad.addColorStop(0, cTop); grad.addColorStop(1, cBot);
      c.fillStyle = grad; c.fillRect(covX, covY, covW, covH);
      c.fillStyle = 'rgba(255,255,255,0.16)'; c.fillRect(covX, covY, 18, covH);
      c.fillStyle = 'rgba(0,0,0,0.28)'; c.fillRect(covX + 18, covY, 5, covH);
      c.strokeStyle = 'rgba(255,248,231,0.35)'; c.lineWidth = 2.2; c.strokeRect(covX + 28, covY + 18, covW - 44, covH - 36);
      c.textAlign = 'center'; c.fillStyle = '#FFFDF7'; c.font = '800 26px "Fraunces", Georgia, serif';
      wrapText(c, b.title, covX + covW / 2 + 6, covY + 150, covW - 56, 32, 4);
    }
    c.restore(); roundRect(c, covX, covY, covW, covH, 10, null, INK, 3.8);

    c.save(); c.translate(covX + 42, covY + covH - 6); c.rotate(0.08);
    c.fillStyle = '#98C33E'; c.strokeStyle = INK; c.lineWidth = 3.2;
    c.beginPath(); c.moveTo(-18, -22); c.lineTo(18, -22); c.lineTo(18, 36); c.lineTo(0, 20); c.lineTo(-18, 36); c.closePath(); c.fill(); c.stroke(); c.restore();
    c.save(); c.translate(covX + covW - 14, covY + 12); c.rotate(0.58);
    roundRect(c, -48, -15, 96, 30, 4, 'rgba(251, 180, 72, 0.92)', INK, 2.8);
    c.strokeStyle = 'rgba(22,22,22,0.25)'; c.lineWidth = 2;
    for (let sx = -32; sx <= 32; sx += 16) { c.beginPath(); c.moveTo(sx, -11); c.lineTo(sx - 5, 11); c.stroke(); }
    c.restore();

    c.fillStyle = INK; c.font = '800 19px "JetBrains Mono", monospace'; c.textAlign = 'center';
    drawCleanText(c, f.read ? (f.year ? `LIDO EM ${f.year}` : 'LIDO') : `${rm.pct}% LIDO`, 26, cardH / 2 - 22);
    c.save(); c.translate(-14, -cardH / 2 - 4); c.rotate(-0.28);
    c.strokeStyle = INK; c.lineCap = 'round'; c.lineJoin = 'round'; c.lineWidth = 12;
    c.beginPath(); c.moveTo(-20, 48); c.lineTo(-20, -36); c.arc(0, -36, 20, Math.PI, 0, false);
    c.lineTo(20, 52); c.arc(3, 52, 17, 0, Math.PI, false); c.lineTo(-14, -18); c.stroke();
    c.strokeStyle = '#E5E7EB'; c.lineWidth = 5.5; c.stroke(); c.restore(); c.restore();

    c.save(); c.translate(548, 818); c.rotate(-0.022);
    roundRect(c, -45, -210, 385, 44, 12, '#98C33E', INK, 3);
    c.fillStyle = INK; c.font = '800 17px "JetBrains Mono", monospace'; c.textAlign = 'center';
    drawCleanText(c, f.read ? '✓ LEITURA CONCLUÍDA' : '◷ LEITURA EM ANDAMENTO', 147, -182);
    c.textAlign = 'left'; c.fillStyle = INK;
    const usedH = fullTitle(c, b.title, -42, -112, 380, 36, 4, '"Fraunces", Georgia, serif', '800', 25), authorY = -112 + usedH + 8;
    c.fillStyle = '#334155'; c.font = '700 22px "Plus Jakarta Sans", sans-serif';
    if (b.author) oneLine(c, `por ${b.author}`, -42, authorY, 380);
    const divY = authorY + 28;
    c.strokeStyle = 'rgba(22,22,22,0.18)'; c.lineWidth = 2; c.beginPath(); c.moveTo(-42, divY); c.lineTo(335, divY); c.stroke();
    const stars = showStars && b.rating > 0; if (stars) drawStarRow(c, b.rating, -42, divY + 42, 26, '#E63946', 'rgba(22,22,22,0.18)', 'left');
    let nextY = divY + (stars ? 64 : 24);
    if (b.genreResolved) {
      const gTxt = `# ${b.genreResolved.toUpperCase()}`; c.font = '800 16px "JetBrains Mono", monospace';
      const gW = Math.max(180, c.measureText(gTxt).width + 40);
      roundRect(c, -42, nextY, gW, 38, 19, '#FFFDF7', INK, 2.5);
      c.fillStyle = INK; c.textAlign = 'center'; drawCleanText(c, gTxt, -42 + gW / 2, nextY + 25); nextY += 38;
    }
    if (f.best) { c.fillStyle = INK; c.textAlign = 'left'; fullTitle(c, f.best, -42, nextY + 38, 380, 24, 2, '"Plus Jakarta Sans", sans-serif', '800'); }
    c.restore();

    c.save(); c.translate(548, 1280); c.rotate(-0.022); c.translate(8, 12);
    const facts = takeFacts(f, 6, 'genero'), boxW = 684, boxH = f.read ? 264 : 330, bx = -boxW / 2, by = -132;
    roundRect(c, bx, by, boxW, boxH, 16, '#E0F2FE', INK, 3.5);
    c.fillStyle = '#7DD3FC'; c.fillRect(bx + 3, by + 3, boxW - 6, 48);
    c.strokeStyle = INK; c.lineWidth = 3.5; c.beginPath(); c.moveTo(bx, by + 51); c.lineTo(bx + boxW, by + 51); c.stroke();
    c.fillStyle = INK; c.font = '800 17px "JetBrains Mono", monospace'; c.textAlign = 'left';
    drawCleanText(c, 'DADOS DA LEITURA', bx + 24, by + 33);
    const per = Math.min(3, facts.length), colW = (boxW - 48) / per, two = facts.length > 3;
    facts.forEach((x, i) => {
      const cx = bx + 24 + (i % 3) * colW, cy = by + (two ? 88 + Math.floor(i / 3) * 92 : 122);
      c.fillStyle = '#475569'; c.font = '700 15px "JetBrains Mono", monospace'; c.textAlign = 'left'; oneLine(c, x.k.toUpperCase(), cx, cy, colW - 16);
      c.fillStyle = INK; fitBox(c, x.v, cx, cy + (two ? 34 : 42), colW - 18, two ? 26 : 34, '"Plus Jakarta Sans", sans-serif', '800', { min: 18 });
    });
    if (!f.read) drawCanvasProgressBar(c, bx + 24, by + boxH - 46, boxW - 48, 20, rm.pct, '#FFFDF7', '#98C33E', INK, 2.5);
    c.restore();

    c.save(); c.translate(W / 2, H / 2 + 28); c.rotate(-0.022);
    c.save(); c.translate(362, -556); c.rotate(0.42);
    roundRect(c, -74, -20, 148, 40, 5, 'rgba(152, 195, 62, 0.92)', INK, 3);
    c.strokeStyle = 'rgba(22,22,22,0.25)'; c.lineWidth = 2;
    for (let sx = -52; sx <= 52; sx += 20) { c.beginPath(); c.moveTo(sx, -14); c.lineTo(sx - 6, 14); c.stroke(); } c.restore();
    c.save(); c.translate(-442, -170); c.rotate(-0.18);
    roundRect(c, -26, -46, 52, 92, 8, '#FFFDF7', INK, 3);
    c.fillStyle = '#F26457'; c.fillRect(-23, -18, 46, 14); c.strokeStyle = INK; c.lineWidth = 2; c.strokeRect(-23, -18, 46, 14); c.restore();
    [[-342, 745, 22, '#F26457'], [352, 762, 18, '#7DD3FC']].forEach(([sx, sy, sr, scol]) => {
      c.save(); c.translate(sx, sy); c.fillStyle = scol; c.strokeStyle = INK; c.lineWidth = 3; c.beginPath();
      for (let i = 0; i < 8; i++) { const r = i % 2 === 0 ? sr : sr * 0.34, a = (i * Math.PI) / 4; if (i === 0) c.moveTo(Math.cos(a) * r, Math.sin(a) * r); else c.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
      c.closePath(); c.fill(); c.stroke(); c.restore();
    });
    c.restore();

    c.save(); c.translate(548, 1554); c.rotate(-0.022);
    const retroFont = 'italic 600 28px "Fraunces", Georgia, serif', bookFont = '800 28px "Plus Jakarta Sans", sans-serif';
    c.font = retroFont; const wRetro = c.measureText('Retro').width;
    c.font = bookFont; const wBook = c.measureText('Book').width;
    const prefix = s.readerName ? `${s.readerName} • ` : '';
    c.font = '600 20px "Plus Jakarta Sans", sans-serif';
    const wPre = prefix ? c.measureText(prefix).width : 0, wAv = signW(prefix, 30), iconSize = 32, gap = 10, totalW = wAv + wPre + iconSize + gap + wRetro + wBook;
    let curX = -totalW / 2;
    if (wAv) { drawSignAvatar(c, curX, -8, 30); curX += wAv; }
    if (prefix) { c.textAlign = 'left'; c.fillStyle = '#475569'; c.font = '600 20px "Plus Jakarta Sans", sans-serif'; drawCleanText(c, prefix, curX, -1); curX += wPre; }
    c.save(); c.translate(curX, -24); c.scale(iconSize / 64, iconSize / 64);
    roundRect(c, 0, 0, 64, 64, 16, '#161616', INK, 3);
    c.fillStyle = '#FFFDF7';
    c.beginPath(); c.moveTo(16, 18); c.bezierCurveTo(22, 18, 28, 20.5, 32, 25); c.bezierCurveTo(36, 20.5, 42, 18, 48, 18);
    c.lineTo(48, 46); c.bezierCurveTo(42, 46, 36, 48, 32, 52.5); c.bezierCurveTo(28, 48, 22, 46, 16, 46); c.closePath(); c.fill();
    c.strokeStyle = '#161616'; c.lineWidth = 2.6; c.beginPath(); c.moveTo(32, 25); c.lineTo(32, 52.5); c.stroke();
    c.fillStyle = '#98C33E'; c.beginPath(); c.moveTo(39, 13); c.lineTo(47, 13); c.lineTo(47, 29); c.lineTo(43, 25.5); c.lineTo(39, 29); c.closePath(); c.fill();
    c.restore();
    const tx = curX + iconSize + gap; c.textAlign = 'left';
    c.font = retroFont; c.fillStyle = INK; drawCleanText(c, 'Retro', tx, 0);
    c.font = bookFont; c.fillStyle = '#5E8C1E'; drawCleanText(c, 'Book', tx + wRetro, 0);
    c.restore();
  }

  // CHECKPOINT MINT, TICKET, STREET MENU, WRAPPED EDITORIAL, BILHETE HOLO
  function drawCheckpointMintBase(c, cfg) {
    const { s, book, starNote, topTag, cardSub, cardRightCode, eyebrowText, headlineWord, gridItems, starRating, showStars, progressPct, cardText, title } = cfg;
    c.fillStyle = '#07100E'; c.fillRect(0, 0, W, H);
    c.fillStyle = 'rgba(110, 247, 212, 0.06)';
    for (let y = 40; y < H; y += 36) for (let x = 30; x < W; x += 36) { c.beginPath(); c.arc(x, y, 3, 0, Math.PI * 2); c.fill(); }
    const mint = '#74F7D8';
    c.save(); c.translate(650, 505); c.rotate(0.14);
    roundRect(c, -210, -280, 420, 560, 20, mint); roundRect(c, -182, -252, 364, 504, 12, '#07100E');
    c.fillStyle = mint; for (let py = -220; py < 220; py += 26) for (let px = -150; px < 150; px += 26) { c.beginPath(); c.arc(px + 7, py + 7, 5, 0, Math.PI * 2); c.fill(); } // estampa regular: com falhas parecia um QR Code
    c.restore();

    c.save(); c.translate(390, 470); c.rotate(-0.08);
    c.shadowColor = 'rgba(116, 247, 216, 0.25)'; c.shadowBlur = 32; roundRect(c, -215, -295, 430, 590, 20, mint); c.shadowBlur = 0;
    c.fillStyle = '#07100E'; c.font = '800 18px "JetBrains Mono", monospace'; c.fillText(topTag, -180, -245);
    for (let bi = 0; bi < 10; bi++) { c.fillStyle = bi < Math.round((progressPct ?? 100) / 10) ? '#07100E' : 'rgba(7,16,14,0.22)'; c.fillRect(-180 + bi * 18, -230, 12, 16); }
    roundRect(c, -175, -204, 350, 340, 14, 'rgba(7, 16, 14, 0.12)', 'rgba(7, 16, 14, 0.22)', 2);
    c.save(); c.shadowColor = 'rgba(0, 0, 0, 0.35)'; c.shadowBlur = 14; c.shadowOffsetY = 6;
    drawBookCoverOrArt(c, book, -108, -196, 216, 324, '#0F2922', '#07100E', mint); c.restore();
    c.fillStyle = '#07100E'; c.font = '700 16px "JetBrains Mono", monospace'; c.fillText(cardSub, -175, 168);
    if (cardText) fitText(c, cardText, -175, 208, 350, 32, '"Plus Jakarta Sans", sans-serif', '800'); else { c.font = '800 32px "Plus Jakarta Sans", sans-serif'; wrapText(c, book ? book.title : s.periodTitle, -175, 208, 350, 36, 1); }
    drawGlobeWireframe(c, -145, 250, 28, 16, '#07100E', 2); drawBarcode(c, -95, 232, 120, 34, '#07100E');
    c.fillStyle = '#07100E'; c.font = '800 20px "JetBrains Mono", monospace'; c.textAlign = 'right'; c.fillText(cardRightCode, 187, 256); c.restore();

    c.textAlign = 'left'; c.fillStyle = mint; c.font = '700 26px "JetBrains Mono", monospace'; c.fillText(eyebrowText, 85, 975);
    fitText(c, headlineWord, 82, 1110, 916, 136, '"Plus Jakarta Sans", sans-serif', '800');

    const hasBar = progressPct !== null && progressPct !== undefined;
    if (hasBar) {
      drawCanvasProgressBar(c, 85, 1142, 780, 18, progressPct, 'rgba(116, 247, 216, 0.18)', mint);
      c.fillStyle = mint; c.font = '800 22px "JetBrains Mono", monospace'; c.textAlign = 'right';
      drawCleanText(c, `${progressPct}%`, 995, 1158);
      c.textAlign = 'left';
    }

    let gridStartY = hasBar ? 1222 : 1200, rowStep = hasBar ? 172 : 185;
    if (title) { // livro único: o título inteiro e o autor embaixo da manchete; a grade fica só com os dados
      const ty = hasBar ? 1228 : 1192; c.fillStyle = '#FFFFFF'; const th = fullTitle(c, title, 85, ty, 910, 46, 2, '"Plus Jakarta Sans", sans-serif', '700', 32);
      c.fillStyle = '#A7F3D0'; c.font = '600 28px "Plus Jakarta Sans", sans-serif'; oneLine(c, book.author, 85, ty + th - 4, 910);
      gridStartY = ty + th + 66; rowStep = Math.min(150, (1716 - gridStartY) / Math.ceil(gridItems.length / 2));
    }
    gridItems.forEach((it, idx) => {
      const col = idx % 2, row = Math.floor(idx / 2), gx = 85 + col * 475, gy = gridStartY + row * rowStep;
      c.fillStyle = mint; c.font = '700 22px "JetBrains Mono", monospace'; c.fillText(`${it.ico}  ${it.k}`, gx, gy);
      c.fillStyle = '#FFFFFF'; fitBox(c, it.v, gx, gy + 62, 435, 50, '"Plus Jakarta Sans", sans-serif', '700', title ? { min: 22, lines: 1 } : { min: 30, list: it.list });
    });
    if (showStars && starRating > 0) {
      drawStarRow(c, starRating, 85, 1755, 38, mint, 'rgba(116,247,216,0.2)', 'left');
      if (starNote) { c.textAlign = 'left'; c.fillStyle = '#A7F3D0'; fitText(c, starNote, 330, 1752, 665, 26, '"Plus Jakarta Sans", sans-serif', '600'); }
    }
    drawRetroBookLogoPill(c, W / 2, H - 64, s.readerName, {
      pillBg: '#0C211C', pillBorder: 'rgba(116, 247, 216, 0.45)', nameColor: '#A7F3D0',
      boxTop: '#0F2E26', boxBot: '#07100E', boxBorder: 'rgba(116, 247, 216, 0.5)',
      bookFill: '#ECFDF9', spineColor: '#07100E', bmTop: '#74F7D8', bmBot: '#2DD4BF',
      retroColor: '#ECFDF9', bookGrad1: '#74F7D8', bookGrad2: '#34D399'
    });
  }
  function drawAnnualCheckpointMint(c, s, showStats, showStars) {
    const fav = s.favoriteBook || s.longestBook;
    const pick = factPicker(s, ...(showStats ? [] : ['longest', ...NUM_FACTS])), ICO = { author: '❖', authors: '❖', genre: '✦', genres: '✦', day: '⚡' };
    const item = (...order) => { const f = pick(...order); return { ico: ICO[f.id] || '★', k: f.label.toUpperCase(), v: f.value, list: f.list }; };
    const gridItems = (showStats ? [
      { ico: '◉', k: s.facts.books.label.toUpperCase(), v: s.facts.books.value }, s.totalPages ? { ico: '◈', k: 'PÁGINAS LIDAS', v: s.totalPages.toLocaleString('pt-BR') } : item('rating', 'month'),
      item(...(s.occasion === 'monthly' ? ['genres'] : ['month']), 'rating'),
      item('best', 'day', 'rating'), item('genres', 'fast', 'longest'), item('author', 'streak', 'longest')
    ] : [
      item('genres', 'rating', 'month'), item('author', 'authors'),
      { ico: '◉', k: favLabel(s).toUpperCase(), v: fav?.title || '—' }, s.facts.longest ? { ico: '◈', k: 'MAIOR OBRA', v: s.facts.longest.value } : item('month', 'day', 'rating')
    ]).filter(it => it.v);
    drawCheckpointMintBase(c, { s, book: fav, topTag: showStats && s.totalPages ? `${s.totalPages.toLocaleString('pt-BR')} PÁGINAS` : 'MINHAS LEITURAS', cardSub: `CHECKPOINT ${s.heroStamp}`, cardRightCode: showStats ? `${s.totalBooks} ${s.totalBooks === 1 ? 'livro' : 'livros'}` : '', eyebrowText: `⚑  CHECKPOINT • ${s.periodShort.toUpperCase()}`, headlineWord: s.heroStamp === 'BOOK' ? 'LEITURAS' : s.occasion === 'monthly' ? MONTHS_PT[s.selectedMonth].toUpperCase() : s.heroStamp, starNote: fav ? `${favLabel(s)}: ${fav.title}` : '', gridItems, starRating: fav ? fav.rating : 0, showStars, progressPct: null });
  }
  function drawSingleCheckpointMint(c, s, showStats, showStars) {
    const b = s.singleBook, f = singleFacts(b, showStats), left = f.items.find(x => x.id === 'falta');
    const gridItems = takeFacts(f, 6, 'falta').map((x, i) => ({ ico: '◉❖◈★✦⚡'[i], k: x.k.toUpperCase(), v: x.v }));
    drawCheckpointMintBase(c, {
      s, book: b,
      topTag: f.read ? 'LIVRO LIDO' : 'LENDO AGORA', title: b.title,
      cardSub: f.read ? (f.year ? 'LIDO EM' : 'NA MINHA ESTANTE') : left ? left.k.toUpperCase() : 'LEITURA', cardText: f.read ? (f.year ? String(f.year) : 'Lido') : left ? left.v : 'Em andamento', cardRightCode: '',
      eyebrowText: `⚑  ${(f.best || 'Checkpoint').toUpperCase()}`, headlineWord: f.read ? 'CONCLUÍDO' : 'LENDO',
      gridItems, starRating: f.read ? b.rating : 0, showStars, progressPct: f.read ? null : f.pct
    });
  }
  function drawTemplateTicketHolo(c, s, isDark, showStats, showStars) {
    c.fillStyle = isDark ? '#0B1012' : '#111215'; c.fillRect(0, 0, W, H);
    if (isDark) { c.fillStyle = 'rgba(110, 243, 214, 0.08)'; for (let x = 40; x < W; x += 36) for (let y = 40; y < H; y += 36) c.fillRect(x, y, 4, 4); }
    const tx = 130, tw = 820, topY = 175, topH = 745, botY = topY + topH, botH = 815;
    const holo = c.createLinearGradient(tx, topY, tx + tw, topY + topH);
    if (isDark) { holo.addColorStop(0, '#5BF2D6'); holo.addColorStop(0.5, '#9F8BFF'); holo.addColorStop(1, '#58B4FF'); }
    else { holo.addColorStop(0, '#BCEFFF'); holo.addColorStop(0.38, '#E4D8FF'); holo.addColorStop(0.7, '#F5F7C6'); holo.addColorStop(1, '#D3FFE8'); }
    roundRect(c, tx, topY, tw, topH, 36, holo);
    [tx + 55, tx + tw - 55].forEach(hx => { c.fillStyle = isDark ? '#0B1012' : '#111215'; c.beginPath(); c.arc(hx, topY + 52, 13, 0, Math.PI * 2); c.fill(); c.strokeStyle = '#181A1F'; c.lineWidth = 3; c.stroke(); });
    drawGlobeWireframe(c, W / 2, topY + 75, 58, 22, '#181A1F', 2.5);
    c.textAlign = 'center'; c.fillStyle = '#181A1F'; c.font = '700 24px "Plus Jakarta Sans", sans-serif'; c.fillText(s.periodShort.toUpperCase(), W / 2, topY + 145);
    c.save(); c.fillStyle = '#14161A';
    fitText(c, showStats ? `${s.totalBooks} ${s.totalBooks === 1 ? 'LIVRO' : 'LIVROS'}` : (s.heroStamp || 'LEITURAS'), W / 2, topY + 395, tw - 120, 124, '"Plus Jakarta Sans", sans-serif', '800');
    c.strokeStyle = '#14161A'; c.lineWidth = 5; c.beginPath(); c.ellipse(W / 2, topY + 350, 315, 86, -0.14, 0, Math.PI * 2); c.stroke(); c.restore();
    c.fillStyle = '#181A1F'; c.font = '700 28px "Plus Jakarta Sans", sans-serif';
    const pick = factPicker(s, 'avg', ...(showStats ? [] : NUM_FACTS)), lead = showStats && s.totalPages ? `${s.totalPages.toLocaleString('pt-BR')} PÁGINAS` : (s.facts.author || s.topBooks[0] && { value: s.topBooks[0].title }).value.toUpperCase();
    fitText(c, `+  ${lead}  +`, W / 2, topY + 530, tw - 100, 28, '"Plus Jakarta Sans", sans-serif', '700');
    roundRect(c, W / 2 - 155, topY + 625, 310, 38, 19, 'rgba(255,255,255,0.45)', '#181A1F', 2.5);
    c.fillStyle = '#181A1F'; fitText(c, (s.facts.genre?.value || (showStats && s.facts.streak?.value) || s.topGenres.slice(0, 2).map(g => g.name).join(' • ') || 'Minhas leituras').toUpperCase(), W / 2, topY + 651, 278, 18, '"JetBrains Mono", monospace', '700');

    const stubBg = isDark ? '#1A2322' : '#DCDDE1', stubText = isDark ? '#ECFDF9' : '#14161A', stubMuted = isDark ? '#8ABFB3' : '#555A64';
    roundRect(c, tx, botY, tw, botH, 36, stubBg);
    c.fillStyle = isDark ? '#0B1012' : '#111215';
    c.beginPath(); c.arc(tx, botY, 26, 0, Math.PI * 2); c.fill(); c.beginPath(); c.arc(tx + tw, botY, 26, 0, Math.PI * 2); c.fill();
    c.save(); c.setLineDash([12, 10]); c.strokeStyle = isDark ? '#324844' : '#9AA0A8'; c.lineWidth = 3;
    c.beginPath(); c.moveTo(tx + 34, botY); c.lineTo(tx + tw - 34, botY); c.stroke(); c.restore();

    c.textAlign = 'left'; c.fillStyle = stubMuted; c.font = '600 19px "JetBrains Mono", monospace'; c.fillText(favLabel(s).toUpperCase(), tx + 52, botY + 66);
    c.fillStyle = stubText; c.font = '800 34px "Plus Jakarta Sans", sans-serif';
    wrapText(c, (s.favoriteBook?.title || s.longestBook?.title || 'RETROSPECTIVA').toUpperCase(), tx + 52, botY + 114, 460, 38, 2);
    c.textAlign = 'right'; c.fillStyle = isDark ? '#5BF2D6' : '#14161A'; c.font = '800 54px "JetBrains Mono", monospace'; c.fillText(`${s.heroStamp}:`, tx + tw - 52, botY + 108);
    c.font = '700 26px "JetBrains Mono", monospace'; c.fillStyle = stubMuted; c.fillText(showStats && s.avgPages ? `${s.avgPages} PÁGS/LIVRO` : 'EDIÇÃO', tx + tw - 52, botY + 150);

    c.textAlign = 'left';
    const TWO = { author: ['AUTOR', 'MAIS LIDO'], genres: s.topGenres.length === 1 ? ['GÊNERO', ''] : ['GÊNEROS', repeats(s.topGenres) ? 'MAIS LIDOS' : 'LIDOS'], day: ['DIA QUE', 'MAIS LEIO'], streak: ['MAIOR', 'SEQUÊNCIA'] };
    const cell = (...order) => { const f = pick(...order), [w1, ...rest] = f.label.toUpperCase().split(' '); const [k1, k2] = TWO[f.id] || [w1, rest.join(' ')]; return { k1, k2, v: f.value.toUpperCase(), list: f.list?.map(g => g.toUpperCase()) }; };
    const gridData = (showStats ? [
      { k1: s.totalBooks === 1 ? 'LIVRO' : 'LIVROS', k2: s.totalBooks === 1 ? 'LIDO' : 'LIDOS', v: String(s.totalBooks) }, s.totalPages ? { k1: 'PÁGINAS', k2: 'TOTAIS', v: s.totalPages.toLocaleString('pt-BR') } : cell('rating', 'authors'),
      cell(...(s.occasion === 'monthly' ? ['genres'] : ['month']), 'rating'), cell('best', 'day', 'rating'),
      cell('author', 'streak', 'longest'), cell('genres', 'fast', 'longest')
    ] : [
      cell('author', 'authors'), cell('genres', 'longest'),
      s.topBooks[1] ? { k1: 'TAMBÉM', k2: 'GOSTEI DE', v: s.topBooks[1].title.toUpperCase() } : cell('longest', 'month'), cell('day', 'rating', 'longest', 'month')
    ]).filter(it => it.v).map((it, i) => ({ ...it, x: i % 2 ? tx + 440 : tx + 52, y: botY + (showStats ? 265 + Math.floor(i / 2) * 110 : 275 + Math.floor(i / 2) * 130) }));
    gridData.forEach(item => {
      c.fillStyle = stubMuted; c.font = '700 17px "JetBrains Mono", monospace'; c.fillText(item.k1, item.x, item.y); c.fillText(item.k2, item.x, item.y + 22);
      c.fillStyle = stubText; fitBox(c, item.v, item.x + 118, item.y + 20, 214, 36, '"Plus Jakarta Sans", sans-serif', '800', { lines: 3, multi: 27, min: 22, center: true, list: item.list });
    });
    if (showStars && s.favoriteBook) drawStarRow(c, s.favoriteBook.rating, tx + 52, botY + 202, 28, isDark ? '#5BF2D6' : '#14161A', isDark ? '#324844' : '#B7BBC2', 'left');
    c.strokeStyle = isDark ? '#324844' : '#B7BBC2'; c.lineWidth = 2; c.beginPath(); c.moveTo(tx + 46, botY + 575); c.lineTo(tx + tw - 46, botY + 575); c.stroke();
    drawChecker(c, tx + 52, botY + 625, 11, 4, 15, stubText, 'transparent'); drawBarcode(c, tx + 275, botY + 625, 290, 62, stubText, false);
    c.save(); c.strokeStyle = stubText; c.lineWidth = 2.5; c.beginPath(); c.arc(tx + tw - 115, botY + 655, 50, 0, Math.PI * 2); c.stroke();
    c.textAlign = 'center'; c.fillStyle = stubText; c.font = '800 18px "JetBrains Mono", monospace'; c.fillText('BOOK', tx + tw - 115, botY + 650); c.fillText(s.heroStamp.slice(0, 4), tx + tw - 115, botY + 674); c.restore();

    drawRetroBookLogoPill(c, W / 2, H - 72, s.readerName, isDark ? {
      pillBg: '#121E1D', pillBorder: 'rgba(91, 242, 214, 0.48)', nameColor: '#A7F3D0', boxTop: '#1A2D2B', boxBot: '#0B1012', boxBorder: 'rgba(91, 242, 214, 0.55)',
      bookFill: '#ECFDF9', spineColor: '#0B1012', bmTop: '#5BF2D6', bmBot: '#58B4FF', retroColor: '#ECFDF9', bookGrad1: '#5BF2D6', bookGrad2: '#58B4FF'
    } : {
      pillBg: '#191B20', pillBorder: 'rgba(228, 216, 255, 0.48)', nameColor: '#D1D5DB', boxTop: '#24262E', boxBot: '#111215', boxBorder: 'rgba(188, 239, 255, 0.5)',
      bookFill: '#F8FAFC', spineColor: '#111215', bmTop: '#BCEFFF', bmBot: '#E4D8FF', retroColor: '#F8FAFC', bookGrad1: '#BCEFFF', bookGrad2: '#E4D8FF'
    });
  }
  function drawTemplateStreetMenu(c, s, showStats, showStars) {
    c.fillStyle = '#0D0E10'; c.fillRect(0, 0, W, H);
    c.fillStyle = '#EAEAEA'; c.font = '800 32px "Plus Jakarta Sans", sans-serif'; c.fillText('RB', 70, 165);
    c.font = '700 22px "JetBrains Mono", monospace'; c.fillText('RETROBOOK', 70, 195);
    ['📚', '☕', '✦'].forEach((ic, idx) => { roundRect(c, 740 + idx * 92, 130, 74, 62, 10, '#1C1E22', '#EAEAEA', 2); c.textAlign = 'center'; c.fillStyle = '#EAEAEA'; c.font = '600 28px "Plus Jakarta Sans", sans-serif'; c.fillText(ic, 777 + idx * 92, 171); });
    c.textAlign = 'left';
    const titleGrad = c.createLinearGradient(70, 220, 1010, 320);
    titleGrad.addColorStop(0, '#BCEFFF'); titleGrad.addColorStop(0.5, '#F9E7B2'); titleGrad.addColorStop(1, '#A7F3D0');
    c.fillStyle = titleGrad; fitText(c, s.periodTitle.toUpperCase(), 70, 295, 940, 72, '"Plus Jakarta Sans", sans-serif', '800');

    const pick = factPicker(s, 'avg', ...(showStats ? [] : NUM_FACTS)), nota = s.facts.rating;
    const pace = [pick.only('day'), pick.only('streak')].filter(Boolean).map(f => (f.id === 'day' ? `leio mais: ${f.value}` : f.value).toUpperCase());
    // sem autor ou gênero repetido, a lista fala dos livros: páginas e tempo de cada um
    const byAuthor = repeats(s.topAuthors), byGenre = repeats(s.topGenres), pageLines = s.readBooks.filter(b => b.pages).sort((a, b) => b.pages - a.pages).slice(0, 3).map(b => `${b.title}: ${b.pages}`), timeLines = timedBooks(s).slice(0, 3).map(x => `${x.b.title}: ${daysTag(x.b)}`);
    const genreLines = s.topGenres.slice(0, 3).map(g => showStats && byGenre ? `${g.name} (${g.count})` : g.name), hasGenres = genreLines.length > 0; // sem gênero conhecido, a caixa fala só do ritmo
    const cards = [
      { y: 350, leftBg: '#C81E2B', accent: '#1E3A8A', barBg: '#C81E2B', title: showStats ? (s.totalBooks === 1 ? 'LIVRO CONCLUÍDO' : 'LIVROS CONCLUÍDOS') : 'TOP LIVROS', pills: [s.periodShort.toUpperCase(), s.readingNowCount ? `${s.readingNowCount} LENDO` : ''].filter(Boolean), lines: s.topBooks.slice(0, 3).map(b => b.title), bigLabel: showStats ? 'TOTAL' : 'TOP 1', bigNum: showStats ? String(s.totalBooks) : `#1`, role: favLabel(s), book: s.favoriteBook },
      { y: 775, leftBg: '#2F4838', accent: '#EA580C', barBg: '#2F4838', title: showStats && !byAuthor && pageLines.length ? 'PÁGINAS POR LIVRO' : !s.topAuthors.length ? 'MINHA ESTANTE' : showStats ? (s.totalPages ? 'PÁGINAS & AUTORES' : 'AUTORES') : byAuthor ? 'AUTORES MAIS LIDOS' : 'AUTORES', pills: [showStats && s.avgPages && s.totalBooks > 1 ? `MÉDIA: ${s.avgPages} PÁGS` : ''].filter(Boolean), lines: showStats && !byAuthor && pageLines.length ? pageLines : s.topAuthors.slice(0, 3).map(a => showStats ? `${a.name} (${a.count})` : a.name).concat(s.topAuthors.length ? [] : ['Autor não informado']), role: 'O maior', bigLabel: showStats && s.totalPages ? 'PÁGINAS' : s.topAuthors.length ? 'AUTORES' : 'LIVROS', bigNum: showStats && s.totalPages ? s.totalPages.toLocaleString('pt-BR') : String(s.topAuthors.length || s.totalBooks), book: s.longestBook },
      { y: 1200, leftBg: '#71C4A7', accent: '#7E22CE', barBg: '#0F172A', title: hasGenres ? 'GÊNEROS & RITMO' : 'RITMO DE LEITURA', pills: pace.length ? pace : [s.periodShort.toUpperCase()], lines: hasGenres ? genreLines : showStats && timeLines.length ? timeLines : [pick('first'), pick('last')].filter(f => f.value).map(f => `${f.label}: ${f.value}`),
        ...(showStats && s.facts.month ? { bigLabel: `LIVROS EM ${s.bestMonth.slice(0, 3).toUpperCase()}`, bigNum: String(s.bestMonthCount) } : showStats && nota ? { bigLabel: 'NOTA MÉDIA', bigNum: nota.value.replace(' ★', '') } : { bigLabel: hasGenres ? 'GÊNEROS' : 'LIVROS', bigNum: String(hasGenres ? s.topGenres.length : s.totalBooks) }),
        role: s.readingNowBook ? 'Lendo agora' : 'O menor', book: s.readingNowBook || s.shortestBook || s.topBooks[1] }
    ];
    cards.forEach((cd, idx) => {
      const y = cd.y, h = 385;
      roundRect(c, 65, y, 310, h, 26, '#EAEAEA'); roundRect(c, 92, y + 32, 256, h - 64, 22, cd.leftBg);
      c.save(); c.translate(220, y + h / 2); c.rotate(idx % 2 === 0 ? -0.16 : 0.15);
      drawBookCoverOrArt(c, cd.book, -75, -108, 150, 216, '#FFFDF9', '#EAEAEA', '#14161A'); c.restore();
      c.fillStyle = '#18181B'; c.font = '700 13px "JetBrains Mono", monospace'; c.textAlign = 'center';
      c.fillText('RETROBOOK • ESPECIAL', 220, y + 22); c.fillText(cd.book && s.totalBooks > 1 ? cd.role.toUpperCase() : 'LEITURA CONCLUÍDA', 220, y + h - 12); c.textAlign = 'left';

      const rx = 390, rw = 625;
      roundRect(c, rx, y, rw, h, 26, idx === 2 ? '#E0F2FE' : '#EFEFEF');
      c.fillStyle = '#14161A'; c.font = '800 38px "Plus Jakarta Sans", sans-serif'; wrapText(c, cd.title, rx + 28, y + 66, rw - 110, 42, 1);
      drawTargetIcon(c, rx + rw - 48, y + 54, 18, cd.accent);
      let px = rx + 28;
      cd.pills.forEach(pl => { c.font = '700 16px "JetBrains Mono", monospace'; const pw = c.measureText(pl).width + 26; roundRect(c, px, y + 92, pw, 32, 16, 'transparent', '#14161A', 2); c.fillStyle = '#14161A'; c.fillText(pl, px + 13, y + 114); px += pw + 10; });
      roundRect(c, rx + 28, y + 148, 285, 148, 16, cd.accent);
      c.fillStyle = '#FFFFFF'; c.font = '700 20px "Plus Jakarta Sans", sans-serif';
      fitList(c, cd.lines, rx + 60, y + 158, 241, 128, { size: 20, min: 17, gap: 18, center: true }).forEach(ly => drawCleanText(c, '•', rx + 44, ly));
      c.fillStyle = cd.accent; c.font = '800 22px "JetBrains Mono", monospace'; c.textAlign = 'right'; c.fillText(cd.bigLabel, rx + rw - 28, y + 172);
       c.fillStyle = idx === 1 ? '#EA580C' : (idx === 0 ? '#1E3A8A' : '#14161A');
      fitText(c, cd.bigNum, rx + rw - 28, y + 286, 210, 108, '"Plus Jakarta Sans", sans-serif', '800'); c.textAlign = 'left';
      roundRect(c, rx + 28, y + 318, rw - 56, 44, 10, cd.barBg);
      c.fillStyle = '#FFFFFF'; c.font = '700 17px "JetBrains Mono", monospace'; wrapText(c, cd.book ? cd.book.title.toUpperCase() : s.periodShort.toUpperCase(), rx + 46, y + 346, rw - 220, 20, 1);
      if (showStars && cd.book) drawStarRow(c, cd.book.rating, rx + rw - 42, y + 347, 19, '#FDE047', 'rgba(255,255,255,0.28)', 'right');
    });

    c.fillStyle = '#9CA3AF'; c.font = '600 20px "JetBrains Mono", monospace';
    [pick('best', 'fast'), pick('fast', 'rating')].filter(f => f.value)
      .forEach((f, i) => fitText(c, `* ${f.label}: ${f.value}`.toUpperCase(), 70, 1655 + i * 40, 750, 20, '"JetBrains Mono", monospace', '600'));
    c.save(); c.textAlign = 'left'; c.fillStyle = 'rgba(234,234,234,0.72)'; c.font = '700 22px "JetBrains Mono", monospace';
    if (s.readerName) drawSignFooter(c, `${s.readerName.toUpperCase()} • ${s.periodShort.toUpperCase()}`, 70, H - 52, 34);
    else drawCleanText(c, s.periodShort.toUpperCase(), 70, H - 52);
    drawRetroBookInlineRight(c, W - 70, H - 50, { boxTop: '#1C1E22', boxBot: '#0D0E10', boxBorder: 'rgba(234, 234, 234, 0.55)', bookFill: '#EAEAEA', spineColor: '#0D0E10', bmTop: '#EA580C', bmBot: '#C81E2B', retroColor: '#EAEAEA', bookGrad1: '#F9E7B2', bookGrad2: '#EA580C' });
    c.restore();
  }
  // ---------- A Torre: os livros do período empilhados, do mais grosso (base) ao mais fino ----------
  // Espessura estimada pelas páginas, em cm: 350 páginas dão cerca de 2 cm (papel comum, capa brochura).
  const torreCm = pages => 0.16 + pages * 0.0053;
  const torreAlt = cm => cm >= 100 ? `${(cm / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} m` : `${cm.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} cm`;
  // [objeto, altura em cm]: só coisas do dia a dia no Brasil, que se entende sem pensar.
  const TORRE_REFS = [
    ['um lápis deitado', 0.7], ['uma peça de dominó deitada', 1], ['um dado de jogo', 1.6], ['uma moeda de 1 real em pé', 2.7], ['um pão de queijo', 3.5], ['uma bola de pingue-pongue', 4],
    ['uma caixinha de fósforos em pé', 5], ['um cubo mágico', 5.7], ['um ovo em pé', 6], ['uma coxinha', 7], ['uma maçã', 7.5], ['uma lata de leite condensado', 8], ['um copo americano', 9],
    ['uma caneca de café', 9.5], ['um rolo de papel higiênico', 10], ['um copo de requeijão', 11], ['uma lata de refrigerante', 12.2], ['um celular pequeno em pé', 14],
    ['uma nota de 100 reais em pé', 15.6], ['um celular grande em pé', 16.5], ['um lápis novo em pé', 18], ['uma caixa de leite', 19.5], ['uma garrafinha de água', 21],
    ['uma bola de futebol', 22], ['uma garrafa long neck', 23], ['uma bola de basquete', 24], ['um caderno universitário', 27.5], ['uma garrafa de cerveja de 600 ml', 29],
    ['uma garrafa de vinho', 30.5], ['um disco de vinil', 31.5], ['uma garrafa PET de 2 litros', 34], ['um liquidificador', 39], ['uma mochila escolar', 43],
    ['um banquinho de plástico', 45], ['um botijão de gás', 48], ['uma mala de mão', 55], ['um filtro de barro', 60], ['um cone de trânsito', 70], ['uma mesa de jantar', 75],
    ['um skate em pé', 80], ['um fogão de quatro bocas', 86], ['uma pia de cozinha', 90], ['um violão em pé', 100], ['uma bicicleta', 108], ['uma criança de 7 anos', 120],
    ['uma criança de 10 anos', 138], ['uma geladeira pequena', 147], ['uma pessoa de 1,60 m', 160], ['uma pessoa de 1,70 m', 170], ['uma geladeira duplex', 180],
    ['um jogador de vôlei', 195], ['uma porta', 210], ['um guarda-roupa', 225], ['uma trave de futebol', 244], ['uma parede de casa', 265], ['uma cesta de basquete', 305],
    ['um ônibus', 320], ['um elefante', 335], ['uma casa térrea com telhado', 380], ['um ônibus de dois andares', 430], ['uma girafa', 500], ['um sobrado', 600],
  ];
  // O objeto de altura mais próxima, com a frase já pronta.
  function torreRef(cm) {
    const [nome, alt] = TORRE_REFS.reduce((a, b) => Math.abs(b[1] - cm) < Math.abs(a[1] - cm) ? b : a), pct = Math.round(cm / alt * 100);
    const frase = pct > 115 ? 'é mais alta que' : pct > 103 ? 'passa um pouco de' : pct >= 97 ? 'tem a altura de' : pct >= 85 ? 'tem quase a altura de' : 'é menor que';
    return { alt, pct, text: `Sua pilha ${frase} ${nome}` };
  }
  // Altura de cada lombada no desenho: até 10 livros na proporção real; acima disso, comprimida para a pilha inteira caber.
  function torreSpines(cms, room) {
    const n = cms.length, gap = n <= 12 ? 6 : n <= 35 ? 4 : n <= 150 ? 2 : 0, usable = room - gap * (n - 1);
    const natural = cms.map(cm => Math.min(n === 1 ? 150 : 122, Math.max(24, cm * 33)));
    if (n <= 10 && natural.reduce((a, b) => a + b, 0) <= usable) return { gap, hs: natural };
    const min = Math.min(usable * 0.56 / n, n >= 70 ? 4 : n >= 40 ? 7 : n >= 20 ? 10 : 14), w = cms.map(cm => cm ** 0.62), sum = w.reduce((a, b) => a + b, 0);
    return { gap, hs: w.map(x => min + x / sum * (usable - min * n)) };
  }
  const TORRE_SPINES = [['#2B4C65', '#F5EFE4'], ['#8F3D34', '#F5EFE4'], ['#2F5B48', '#F5EFE4'], ['#D8CFC0', '#1C1815'], ['#493855', '#F5EFE4'], ['#9B622F', '#F8F2E8'], ['#2E323C', '#F5EFE4'], ['#644432', '#F5EFE4'], ['#2E5B6B', '#F5EFE4'], ['#5E303C', '#F5EFE4'], ['#4C5C3D', '#F5EFE4'], ['#C2593B', '#FFF7EC']];
  const TORRE_DARK = { bg: '#0F0D0B', bg2: '#13100D', ink: '#F4EDE2', muted: '#A6998A', dim: '#8C7E6F', accent: '#D48A5C', rule: 'rgba(244,237,226,0.12)', frame: 'rgba(212,138,92,0.28)', feat: '#171411', prof: '#1C1714', eq1: '#D48A5C', eq2: '#E3A57D', eqInk: '#17120E', eqSub: '#35271D', eqPill: 'rgba(23,18,14,0.14)',
    author: '#1B1613', thick: '#1A1612', fast: '#171411', avg: '#1D1915', base: '#2A241E', grid: 'rgba(244,237,226,0.04)', badge: 'rgba(212,138,92,0.18)', badgeInk: '#F0BE9A', star: '#E3A57D', starOff: 'rgba(244,237,226,0.18)' };
  const TORRE_LIGHT = { bg: '#FAF5EE', bg2: '#F5EFE6', ink: '#382E2A', muted: '#73655F', dim: '#857469', accent: '#B8765E', rule: 'rgba(56,46,42,0.13)', frame: 'rgba(207,160,140,0.55)', feat: '#FBECE4', prof: '#F6EDE4', eq1: '#FCF2D9', eq2: '#F9E8C3', eqInk: '#382E2A', eqSub: '#69573F', eqPill: 'rgba(105,87,63,0.12)',
    author: '#E8EFF5', thick: '#EBF2EC', fast: '#F1ECF7', avg: '#F7EFE8', base: '#D8C8B8', grid: 'rgba(207,160,140,0.10)', badge: 'rgba(184,118,94,0.15)', badgeInk: '#8F4F38', star: '#B8765E', starOff: 'rgba(56,46,42,0.16)' };
  function torreBg(c, T) {
    const bg = c.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, T.bg); bg.addColorStop(1, T.bg2); c.fillStyle = bg; c.fillRect(0, 0, W, H);
    c.strokeStyle = T.grid; c.lineWidth = 1; c.beginPath();
    for (let g = 68; g < H; g += 68) { c.moveTo(0, g); c.lineTo(W, g); if (g < W) { c.moveTo(g, 0); c.lineTo(g, H); } } c.stroke();
    roundRect(c, 28, 28, W - 56, H - 56, 26, null, T.frame, 2);
  }
  function drawTorre(c, s, isDark, showStats, showStars) {
    ensureOursFonts();
    const T = isDark ? TORRE_DARK : TORRE_LIGHT, L = 64, R = W - L, serif = z => `700 ${z}px "Fraunces", Georgia, serif`, mono = z => `600 ${z}px "JetBrains Mono", monospace`, monoB = oMono, sans = z => `600 ${z}px "Plus Jakarta Sans", sans-serif`;
    // Livro sem páginas conta com a espessura média dos outros.
    const avg = s.avgPages || 300, books = s.readBooks.map(b => ({ b, cm: torreCm(b.pages || avg) })).sort((x, y) => y.cm - x.cm), n = books.length, total = books.reduce((a, x) => a + x.cm, 0);
    const box = (x, y, w, h, r, fill) => roundRect(c, x, y, w, h, r, fill, T.rule, 2), rule = (x0, x1, y) => { c.strokeStyle = T.rule; c.lineWidth = 2; c.beginPath(); c.moveTo(x0, y); c.lineTo(x1, y); c.stroke(); };

    torreBg(c, T);

    oBrand(c, L, 68, T);
    rule(L, R, 138);

    const big = s.totalPages || n, size = big >= 50000 ? 114 : big >= 10000 ? 132 : 154, numW = oText(c, oNum(big), L, 296, serif(size), T.ink, 'left', -0.03 * size);
    oText(c, s.totalPages ? (big === 1 ? 'página de altura' : 'páginas de altura') : (n === 1 ? 'livro de altura' : 'livros de altura'), L + numW + 20, 292, 'italic 500 50px "Fraunces", Georgia, serif', T.accent);
    oText(c, `${oNum(n)} ${n === 1 ? 'VOLUME LIDO' : 'VOLUMES LIDOS'} · ALTURA ESTIMADA DE ${torreAlt(total)}`, L, 344, mono(21), T.muted);

    // Leitura em destaque: a favorita do período (maior nota)
    const fav = s.favoriteBook, fx = L + 160, fr = R - 26, favDays = getSingleReadingMetrics(fav).days;
    box(L, 382, R - L, 216, 26, T.feat); oCover(c, fav, L + 80, 490, 108);
    oText(c, favLabel(s).toUpperCase(), fx, 424, monoB(17), T.accent, 'left', 1.5);
    if (showStars) drawStarRow(c, fav.rating, fr, 426, 24, T.star, T.starOff, 'right');
    c.font = serif(36); const two = c.measureText(fav.title).width > fr - fx; if (two) c.font = serif(30);
    c.fillStyle = T.ink; c.textAlign = 'left'; getWrappedLines(c, fav.title, fr - fx, 2).forEach((l, i) => c.fillText(l, fx, (two ? 460 : 466) + i * 32));
    oLine(c, fav.author, fx, two ? 520 : 500, fr - fx, 22, 16, sans, T.muted);
    if (showStats) {
      const cells = [fav.pages && [oNum(fav.pages), fav.pages === 1 ? 'PÁGINA' : 'PÁGINAS'], favDays > 0 && [oNum(favDays), favDays === 1 ? 'DIA LENDO' : 'DIAS LENDO']].filter(Boolean);
      if (cells.length) rule(fx, fr, 534);
      cells.forEach(([v, k], i) => { oText(c, v, fx + i * 170, 564, monoB(26), T.ink); oText(c, k, fx + i * 170, 585, mono(15), T.dim); });
      if (fav.pages) { oText(c, torreAlt(torreCm(fav.pages)), fr, 564, monoB(26), T.accent, 'right'); oText(c, 'LOMBADA', fr, 585, mono(15), T.dim, 'right'); }
    }

    // A torre
    const top = 640, bot = 1796, tw = 496, x0 = L + 64, x1 = L + tw - 48, { gap, hs } = torreSpines(books.map(x => x.cm), bot - top - 68), step = n <= 8 ? 1 : n <= 20 ? 3 : n <= 45 ? 5 : Math.ceil(n / 100) * 10;
    c.save(); c.setLineDash([7, 7]); c.strokeStyle = T.rule; c.lineWidth = 2; c.beginPath(); for (const x of [L, L + tw]) { c.moveTo(x, top); c.lineTo(x, bot); } c.stroke(); c.restore();
    oText(c, 'ESCALA EM CM', L + 18, top + 28, mono(16), T.dim); oText(c, `${oNum(n)} ${n === 1 ? 'VOL.' : 'VOLS.'}`, L + tw - 18, top + 28, mono(16), T.dim, 'right');
    let y = bot - 14, acc = 0, lastTick = Infinity;
    books.forEach(({ b, cm }, i) => {
      const h = hs[i], x = x0 + (n <= 24 ? ((i * 17) % 9 - 4) * 2 : 0), w = x1 - x0, [fill, ink] = TORRE_SPINES[i % TORRE_SPINES.length], mid = y - h / 2; y -= h; acc += cm;
      roundRect(c, x, y, w, h, 4, fill); const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, 'rgba(255,255,255,0.2)'); g.addColorStop(0.25, 'rgba(255,255,255,0.04)'); g.addColorStop(0.7, 'rgba(0,0,0,0.04)'); g.addColorStop(1, 'rgba(0,0,0,0.34)'); roundRect(c, x, y, w, h, 4, g);
      const pg = b.pages && h >= 16 ? `${oNum(b.pages)}p` : '', z = h >= 30 ? 15 : 12, pw = pg ? oText(c, pg, x + w - 12, mid + z * 0.36, mono(z), ink, 'right') + 24 : 12;
      if (h >= 58) { oLine(c, b.title, x + 16, mid, w - 20 - pw, 22, 18, serif, ink); c.save(); c.globalAlpha = 0.75; oLine(c, b.author.toUpperCase(), x + 16, mid + 22, w - 20 - pw, 14, 12, sans, ink); c.restore(); }
      else if (h >= 30) oLine(c, b.title, x + 14, mid + 7, w - 18 - pw, 21, 17, serif, ink);
      else if (h >= 16) oLine(c, b.title, x + 10, mid + 5, w - 14 - pw, 14, 12, sans, ink);
      if ((i === 0 || i === n - 1 || (i + 1) % step === 0) && lastTick - mid >= 18) {
        lastTick = mid; oText(c, oNum(acc), L + 50, mid + 5, mono(15), T.dim, 'right'); oText(c, String(i + 1), L + tw - 34, mid + 5, mono(15), T.dim);
      }
      y -= gap;
    });
    roundRect(c, L, bot - 14, tw, 14, 4, T.base);

    // Coluna da direita, de baixo para cima: cartão sem dado não aparece e os outros descem.
    const cx = L + tw + 38, cw = R - cx, author = s.facts.author ? s.topAuthors[0] : null, thick = s.longestBook, fast = s.readBooks.map(b => ({ b, days: getSingleReadingMetrics(b).days })).filter(x => x.b.pages && x.days > 0).sort((a, z) => z.b.pages / z.days - a.b.pages / a.days)[0];
    let cy = bot; const card = (h, fill, draw) => { cy -= h; box(cx, cy, cw, h, 22, fill); draw(cy); cy -= 14; };
    const small = (label, b, t) => { oCover(c, b, cx + 56, t + 82, 72); oText(c, label, cx + 110, t + 42, monoB(16), T.accent); };
    if (showStats && s.avgPages) card(146, T.avg, t => { oText(c, 'LIVRO MÉDIO', cx + 26, t + 44, monoB(16), T.accent); oText(c, `${oNum(s.avgPages)} p`, cx + 26, t + 106, serif(46), T.ink); oText(c, `~${torreAlt(torreCm(s.avgPages))}/lomb.`, cx + cw - 26, t + 104, mono(18), T.muted, 'right'); });
    if (showStats && fast) card(166, T.fast, t => {
      small('SUBIDA MAIS RÁPIDA', fast.b, t); oLine(c, fast.b.title, cx + 110, t + 76, cw - 130, 24, 16, serif, T.ink);
      oText(c, `${oNum(fast.b.pages)} p em ${oNum(fast.days)} ${fast.days === 1 ? 'dia' : 'dias'}`, cx + 110, t + 106, mono(18), T.muted); oPill(c, `${oNum(Math.round(fast.b.pages / fast.days))} p/dia`, cx + 110, t + 118, 16, T.badge, T.badgeInk, 'left', monoB(16));
    });
    if (showStats && thick?.pages) card(166, T.thick, t => {
      small('MAIOR CALHAMAÇO', thick, t); c.font = serif(24); c.fillStyle = T.ink; c.textAlign = 'left'; const ls = getWrappedLines(c, thick.title, cw - 130, 2); ls.forEach((l, i) => c.fillText(l, cx + 110, t + 76 + i * 28));
      oText(c, `${oNum(thick.pages)} p · ${torreAlt(torreCm(thick.pages))}`, cx + 110, t + 80 + ls.length * 28, mono(18), T.muted);
    });
    if (showStats && author) card(142, T.author, t => {
      c.beginPath(); c.arc(cx + 52, t + 71, 28, 0, Math.PI * 2); c.fillStyle = T.badge; c.fill(); c.strokeStyle = T.accent; c.lineWidth = 2.5; c.stroke();
      const p = author.name.split(/\s+/).filter(Boolean); oText(c, (p.length > 1 ? p[0][0] + p[p.length - 1][0] : p[0].slice(0, 2)).toUpperCase(), cx + 52, t + 79, serif(22), T.accent, 'center');
      oText(c, 'AUTOR MAIS LIDO', cx + 96, t + 44, monoB(16), T.accent); oLine(c, author.name, cx + 96, t + 80, cw - 118, 25, 17, serif, T.ink);
      oText(c, `${oBooks(author.count)}${author.pages ? ` · ${oNum(author.pages)} p` : ''}`, cx + 96, t + 112, mono(18), T.muted);
    });
    const ref = torreRef(total), eq = c.createLinearGradient(cx, cy - 212, cx + cw, cy); eq.addColorStop(0, T.eq1); eq.addColorStop(1, T.eq2);
    card(212, eq, t => {
      oText(c, torreAlt(total), cx + 26, t + 68, serif(54), T.eqInk); c.font = sans(21); c.fillStyle = T.eqSub; c.textAlign = 'left'; getWrappedLines(c, ref.text, cw - 52, 2).forEach((l, i) => c.fillText(l, cx + 26, t + 108 + i * 27));
      oPill(c, `${oNum(ref.pct)}% de ${torreAlt(ref.alt)}`, cx + 26, t + 158, 17, T.eqPill, T.eqSub, 'left', monoB(17));
    });
    if (s.readerName) { // perfil: a foto e o @ da conta (ou só o nome, sem login)
      const av = state.signOn ? 54 : 18, font = z => mono(z); c.font = font(22); const w = Math.min(cw, c.measureText(s.readerName).width + av + 34); cy -= 66;
      box(cx, cy, w, 66, 33, T.prof); if (state.signOn) drawSignAvatar(c, cx + 11, cy + 33, 46); oLine(c, s.readerName, cx + av + 14, cy + 41, w - av - 34, 22, 15, font, T.ink);
    }

    // Mês em cima do perfil; livros sem data não têm mês para mostrar.
    const [m1, m2] = s.periodShort === 'RetroBook' ? ['Minhas', 'leituras'] : [MONTHS_PT[s.selectedMonth], `de ${s.selectedYear}`];
    oLine(c, m1, cx, cy - 82, cw, 72, 48, serif, T.ink); oText(c, m2, cx, cy - 30, 'italic 500 46px "Fraunces", Georgia, serif', T.accent);

    rule(L, R, 1824); oText(c, '*estimativa: papel comum + capa brochura', L, 1860, mono(16), T.dim); oText(c, 'retrobookapp.pages.dev', R, 1860, monoB(19), T.ink, 'right');
  }
  // ---------- Resenha: um livro só (concluído ou em andamento), com o fundo e as cores da Torre ----------
  // Etiquetas do catálogo (em inglês) que viram gênero na arte; as outras não aparecem.
  const GENRE_TAGS = { 'fantasy': 'Fantasia', 'dark fantasy': 'Fantasia Sombria', 'science fiction': 'Ficção Científica', 'romance': 'Romance', 'historical fiction': 'Ficção Histórica', 'contemporary': 'Contemporâneo', 'lgbtq': 'LGBTQIA+', 'lgbtq+': 'LGBTQIA+', 'queer': 'LGBTQIA+', 'young adult': 'Jovem Adulto', 'young adult fiction': 'Jovem Adulto', 'juvenile fiction': 'Infantojuvenil', 'children': 'Infantil',
    'magical realism': 'Realismo Mágico', 'adventure': 'Aventura', 'horror': 'Terror', 'thriller': 'Suspense', 'suspense': 'Suspense', 'mystery': 'Mistério', 'crime': 'Policial', 'dystopian': 'Distopia', 'dystopia': 'Distopia', 'classics': 'Clássicos', 'poetry': 'Poesia', 'drama': 'Drama', 'humor': 'Humor', 'war': 'Guerra', 'manga': 'HQ & Mangá', 'comics': 'HQ & Mangá', 'graphic novels': 'HQ & Mangá',
    'biography': 'Biografia', 'memoir': 'Memórias', 'autobiography': 'Autobiografia', 'history': 'História', 'philosophy': 'Filosofia', 'psychology': 'Psicologia', 'self-help': 'Autoajuda', 'self help': 'Autoajuda', 'business': 'Negócios', 'religion': 'Religião', 'nonfiction': 'Não Ficção', 'fiction': 'Ficção' };
  function pickGenres(own, tags) {
    const HQ = 'HQ & Mangá', found = tags.map(t => GENRE_TAGS[String(t).trim().toLowerCase()]), isHq = own === HQ || found[0] === HQ;
    const all = [...new Set([own, ...found.slice(0, 7)])].filter(g => g && (g !== HQ || isHq)), named = all.filter(g => !/^(Literatura & )?Ficção$/.test(g));
    return (named.length ? named : all).slice(0, 4);
  }
  const genreTagsOf = new Map(); // título e autor -> { tags, ready }: etiquetas do catálogo e a promessa de quando chegam
  // Pede as etiquetas uma vez por livro e redesenha quando chegam; sem resposta, fica só o gênero da conta.
  function askGenreTags(b) {
    const key = `${norm(b.title)}::${norm(b.author)}`, by = t => norm(String(t || '').split(',')[0]), name = t => norm(String(t || '').replace(/\s*[:(].*$/, ''));
    if (genreTagsOf.has(key)) return genreTagsOf.get(key);
    const got = { tags: [], ready: null }; genreTagsOf.set(key, got);
    got.ready = fetch(`/api/search?q=${encodeURIComponent(`${b.title.replace(/\s*\(.*$/, '')} ${String(b.author || '').split(',')[0]}`.trim())}`).then(r => r.json()).then(d => {
      const hit = (d.books || []).find(x => x.genres?.length && name(x.title) === name(b.title) && (!b.author || by(x.author) === by(b.author)));
      if (hit) { got.tags = hit.genres; window.rbRedrawStudio(); }
    }).catch(() => {});
    return got;
  }
  // Opinião no story: o que a pessoa escreveu no Estúdio ou, sem isso, a resenha do Perfil. 1000 caracteres cabem inteiros até na leitura em andamento com duas fileiras de gêneros (letra 22).
  const OPINION_MAX = 1000;
  function clipOpinion(t, keepLines = false) { // keepLines: a citação mantém as linhas como estão no livro
    const s = (keepLines ? String(t || '').replace(/[^\S\n]+/g, ' ').replace(/ ?\n\s*/g, '\n') : String(t || '').replace(/\s+/g, ' ')).trim(); if (s.length <= OPINION_MAX) return s;
    const cut = s.slice(0, OPINION_MAX - 1), at = cut.search(/\s\S*$/); return `${(at > 0 ? cut.slice(0, at) : cut).replace(/[\s,;:.]+$/, '')}…`;
  }
  const opinionKey = b => `${window.rbMe?.handle || ''}|${norm(b.title)}::${norm(b.author)}`;
  const readOpinions = () => { try { return JSON.parse(localStorage.getItem('rb_opinioes')) || {}; } catch { return {}; } };
  const opinionOf = b => clipOpinion(readOpinions()[opinionKey(b)] || window.rbReviewOf?.(b));
  const opinionBox = document.getElementById('opinionBox'), opinionInput = document.getElementById('opinionInput');
  function syncOpinionBox() {
    const b = state.occasion === 'single' && state.stats?.singleBook, on = Boolean(b) && /^resenha-/.test(getActiveTemplatesList()[state.activeIndex]?.id || '');
    opinionBox.hidden = !on; if (!on) return;
    const reading = getSingleReadingMetrics(b).isReading;
    document.getElementById('opinionLabel').textContent = reading ? 'O que estou achando' : 'Minha opinião';
    opinionInput.placeholder = reading ? 'Conte o que você está achando até aqui…' : 'Conte o que você achou do livro…';
    if (document.activeElement !== opinionInput) opinionInput.value = opinionOf(b);
    document.getElementById('opinionCount').textContent = `${opinionInput.value.length}/${OPINION_MAX}`;
  }
  opinionInput.addEventListener('input', () => {
    const b = state.stats?.singleBook; if (!b) return;
    const all = readOpinions(), k = opinionKey(b); if (opinionInput.value.trim()) all[k] = opinionInput.value; else delete all[k]; // campo vazio volta para a resenha do Perfil
    try { localStorage.setItem('rb_opinioes', JSON.stringify(all)); } catch {}
    window.rbRedrawStudio();
  });
  window.rbRedrawStudio = () => { if (state.stats && state.occasion === 'single') { renderAllThumbnails(); renderMainStory(); } };
  // Post do feed (citação ou resenha) nos modelos Resenha -> PNG. Os números da leitura só aparecem no seu próprio post: vêm da sua estante.
  window.rbPostResenha = async (t, isDark) => {
    const cite = t.kind === 'citation', mine = !cite && t.mine && window.rbReadings(window.rbMyBooks()).filter(b => window.rbBookKey(b) === window.rbBookKey(t)).pop();
    const b = { title: t.title, author: t.author || '', isbns: [], bookshelves: '', explicitGenre: t.genre === 'Literatura & Ficção' ? '' : t.genre || '', rating: cite ? 0 : t.rating || 0, readingState: 'finished', pages: mine?.pages || 0, startDateFormatted: mine?.start || '', dateFormatted: mine?.date || '' };
    const tags = askGenreTags(b);
    [b.coverImg] = await Promise.all([loadCorsImage(t.cover), loadOursFonts(), Promise.race([tags.ready, new Promise(ok => setTimeout(ok, 4000))])]); // catálogo lento não segura o story
    const body = clipOpinion(t.body, cite), page = cite && t.extra?.page;
    const post = { head: cite ? ['Citação', 'do livro'] : ['Leitura', 'concluída'], by: t.handle ? `@${t.handle}` : t.name || '', label: t.mine ? 'minha opinião' : 'opinião', cite, page: page ? `página ${oNum(page)}` : '', text: cite ? body.replace(/^[“"]([^“”"]*)[”"]$/, '$1') : body }; // a citação já leva as aspas grandes do modelo
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; drawResenha(cv.getContext('2d'), { singleBook: b, post }, isDark, true, true);
    return new Promise((ok, no) => cv.toBlob(x => x ? ok(x) : no(new Error('png')), 'image/png'));
  };
  function drawResenha(c, s, isDark, showStats, showStars) {
    ensureOursFonts();
    const T = isDark ? TORRE_DARK : TORRE_LIGHT, L = 64, R = W - L, sans = (z, w = 800) => `${w} ${z}px "Plus Jakarta Sans", sans-serif`, mono = z => `600 ${z}px "JetBrains Mono", monospace`;
    const { b, read, pct, nums } = oBookFacts(s, showStats, showStars);
    const post = s.post, text = post ? post.text : s === state.stats ? opinionOf(b) : clipOpinion(b.review), genres = pickGenres(getBookGenre({ isbns: [], ...b }), post || s === state.stats ? askGenreTags(b).tags : []);
    const f = post ? null : singleFacts(b, showStats), blank = !post && !text, tiles = blank && showStats ? takeFacts(f, 6, 'genero') : []; // sem opinião escrita, a capa e os dados ocupam a página
    torreBg(c, T); oBrand(c, L, 68, T); oBrand(c, L, 1790, T); oText(c, 'retrobookapp.pages.dev', R, 1822, oMono(22), T.ink, 'right');
    if (post) oLine(c, post.by, R, 98, 560, 26, 18, mono, T.muted, 'right');

    // Gêneros em cima do rodapé, de baixo para cima: `bottom` é onde o resto tem de parar.
    const rows = [[]]; let x = 0; c.font = mono(24);
    for (const g of genres) { const w = c.measureText(g).width + 24 * 1.9; if (x && x + w > R - L) { rows.push([]); x = 0; } rows[rows.length - 1].push([g, x]); x += w + 14; }
    let bottom = 1740 - (genres.length ? rows.length * 66 : 0);
    rows.forEach((r, i) => r.forEach(([g, gx]) => oPill(c, g, L + gx, bottom + i * 66, 24, T.badge, T.badgeInk, 'left', mono(24)))); bottom -= 44;

    const y0 = 176, wrap = (z, font) => { c.font = font(z); return text.split('\n').flatMap(p => getWrappedLines(c, p, R - L, 999)); };
    // Citação: quanto menor o trecho, maiores a capa e a letra (até 76), para não sobrar espaço; os compridos ficam com a capa normal e a letra desce até 22.
    const quote = z => `italic 500 ${z}px "Fraunces", Georgia, serif`, MARK = 1.25, LH = 1.34; let cw = blank ? (tiles.length > 2 ? 470 : 510) : 380, qz = 76, ql = [];
    if (post?.cite) {
      const fits = (w, z) => { ql = wrap(z, quote); return (ql.length * LH + MARK) * z <= bottom - (y0 + w * 1.5 + 44); };
      cw = [540, 500, 460, 420].find(w => { for (qz = 76; qz >= 56; qz -= 2) if (fits(w, qz)) return true; return false; }) || 380;
      if (cw === 380) for (qz = 76; qz > 22 && !fits(cw, qz);) qz--;
    }
    const ch = cw * 1.5;
    oCover(c, b, L + oHalf(cw, 2), y0 + ch / 2, cw, -2);
    const tx = L + 2 * oHalf(cw, 2) + 44, tw = R - tx, widest = (ws, z) => { c.font = sans(z); return Math.max(...ws.map(w => c.measureText(w).width)); };
    const [l1, l2] = post ? post.head : read ? ['Leitura', 'concluída'] : ['Leitura em', 'andamento']; let z = 86; while (z > 30 && widest([l1, l2], z) > tw) z -= 2;
    oText(c, l1, tx, y0 + z * 0.78, sans(z), T.ink, 'left', -1); oText(c, l2, tx, y0 + z * 1.84, sans(z), T.accent, 'left', -1);
    let y = y0 + ch - 6;
    if (showStars && b.rating > 0) { // estrelas apagadas e, por cima, a parte da nota: meia estrela corta no meio
      drawStarRow(c, 5, tx, y, 46, T.starOff, T.starOff); c.font = sans(46, 700); const r = Math.round(b.rating * 2) / 2, full = Math.floor(r);
      c.save(); c.beginPath(); c.rect(tx, y - 60, full * 46 * 1.15 + (r % 1 ? c.measureText('★').width / 2 : 0), 80); c.clip(); drawStarRow(c, 5, tx, y, 46, T.star, T.star); c.restore(); y -= 66;
    }
    if (post?.page) { oLine(c, post.page, tx, y, tw, 25, 18, mono, T.accent); y -= 46; }
    if (b.author) { oLine(c, b.author, tx, y, tw, 27, 19, mono, T.muted); y -= 52; }
    let tz = 52; while (tz > 24 && widest(String(b.title).split(' '), tz) > tw) tz -= 2;
    for (c.font = sans(tz); tz > 32 && !fitsIn(c, b.title, tw, 4); c.font = sans(tz -= 1)); // título grande diminui um pouco antes de ser cortado
    c.fillStyle = T.ink; c.textAlign = 'left'; const ls = getWrappedLines(c, b.title, tw, 4); ls.forEach((l, i) => c.fillText(l, tx, y - (ls.length - 1 - i) * tz * 1.14));

    y = y0 + ch + 44;
    if (tiles.length) {
      const rows = Math.ceil(tiles.length / 2), w = (R - L - 18) / 2, big = tiles.length < 3, h = Math.min(big ? 340 : 230, (bottom - y - (read ? 0 : 124) - (rows - 1) * 18) / rows);
      tiles.forEach((t, i) => {
        const nx = L + (i % 2) * (w + 18), ny = y + Math.floor(i / 2) * (h + 18), tw2 = i === tiles.length - 1 && i % 2 === 0 ? R - L : w, my = ny + h / 2;
        roundRect(c, nx, ny, tw2, h, 26, T.prof, T.rule, 2); oText(c, t.k.toLowerCase(), nx + 34, my - (big ? 56 : 26), mono(big ? 28 : 24), T.muted);
        c.textAlign = 'left'; c.fillStyle = T.ink; fitBox(c, t.v, nx + 34, my + (big ? 66 : 42), tw2 - 64, big ? 116 : 56, '"Plus Jakarta Sans", sans-serif', '800', { min: 32 });
      });
      y += rows * (h + 18) + 26;
    } else if (nums.length) {
      const w = (R - L - (nums.length - 1) * 18) / nums.length;
      nums.forEach(([n, k], i) => { const nx = L + i * (w + 18); roundRect(c, nx, y, w, 138, 26, T.prof, T.rule, 2); oLine(c, n, nx + 30, y + 66, w - 60, 54, 30, sans, T.ink); oLine(c, k, nx + 30, y + 108, w - 48, 22, 15, mono, T.muted); });
      y += 182;
    }
    if (!read) {
      const end = !blank && ['fim', 'ha'].map(id => f.items.find(x => x.id === id)).find(Boolean); // a previsão conta mais do que os dias já passados
      oText(c, blank ? `${pct}% do livro` : 'progresso', L, y + 18, oMono(25), T.accent); if (end) oText(c, `${end.k.toLowerCase()} ${end.v}`, R, y + 18, mono(24), T.muted, 'right');
      roundRect(c, L, y + 46, R - L, 30, 15, T.badge); if (pct > 0) roundRect(c, L, y + 46, Math.max(30, (R - L) * pct / 100), 30, 15, T.accent); y += 124;
    }
    if (!text) return;
    const cut = (ls, room) => { const max = Math.max(1, Math.floor(room)); if (ls.length > max) { ls.length = max; ls[max - 1] = `${ls[max - 1].slice(0, -2).trimEnd()}…`; } return ls; };
    if (post?.cite) { // aspas e trecho no meio do espaço livre
      cut(ql, (bottom - y) / qz / LH - MARK / LH); y += (bottom - y - (ql.length * LH + MARK) * qz) / 2;
      c.textAlign = 'left'; c.fillStyle = T.accent; c.font = `600 ${qz * 3}px "Fraunces", Georgia, serif`; const m = c.measureText('“'); c.fillText('“', L + m.actualBoundingBoxLeft, y + m.actualBoundingBoxAscent);
      c.fillStyle = T.ink; c.font = quote(qz); ql.forEach((l, i) => c.fillText(l, L, y + (MARK + 0.95 + i * LH) * qz)); return;
    }
    oText(c, post ? post.label : read ? 'minha opinião' : 'o que estou achando', L, y + 18, oMono(25), T.accent); y += 40;
    // Texto curto fica sempre em 40; a letra só diminui quando ele não cabe mais (perto de 370 caracteres em andamento, 460 concluída), até 22.
    let rz = 40, lines; for (;; rz--) { lines = wrap(rz, z => sans(z, 600)); if (rz <= 22 || lines.length * rz * 1.42 <= bottom - y) break; }
    c.fillStyle = T.ink; c.textAlign = 'left'; cut(lines, (bottom - y) / (rz * 1.42)).forEach((l, i) => c.fillText(l, L, y + rz + i * rz * 1.42));
  }
  function drawTemplateWrappedEditorial(c, s, isDark, showStats, showStars) {
    const bg = isDark ? '#141413' : '#EAEAE4', fg = isDark ? '#F5F5F0' : '#111111', muted = isDark ? '#A3A39E' : '#4B4B48', accent = isDark ? '#E8FF5A' : '#F44322', stripeColor = isDark ? '#2A2A27' : '#111111';
    c.fillStyle = bg; c.fillRect(0, 0, W, H);
    c.save(); c.beginPath(); c.rect(380, 120, 700, 760); c.clip(); c.strokeStyle = stripeColor; c.lineWidth = 28;
    // Atrás da capa só os círculos (sem as listras verticais); no Editorial claro eles ficam em 15% de opacidade.
    if (!isDark) c.globalAlpha = 0.15;
    for (let r = 80; r < 680; r += 56) { c.beginPath(); c.arc(980, 540, r, 0, Math.PI * 2); c.stroke(); }
    c.restore();
    c.save(); c.translate(215, 865); c.rotate(-Math.PI / 2); c.fillStyle = accent; c.font = '800 210px "Plus Jakarta Sans", sans-serif'; c.fillText(s.heroStamp.slice(0, 5), 0, 0); c.restore();
    c.save(); c.strokeStyle = fg; c.lineWidth = 3;
    for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(40, 260 + i * 150); c.bezierCurveTo(220, 180 + i * 120, 320, 480 + i * 90, 520, 340 + i * 110); c.stroke(); } c.restore();

    const fx = 330, fy = 225, fw = 454, fh = 680, feat = [s.favoriteBook, ...(s.topBooks || [])].find(b => b && b.coverImg) || s.favoriteBook || s.longestBook; // destaque com capa sempre que houver uma
    roundRect(c, fx, fy, fw, fh, 14, isDark ? '#242422' : '#D63E28', fg, 4);
    if (feat && feat.coverImg) { c.save(); roundRect(c, fx + 8, fy + 8, fw - 16, fh - 16, 10); c.clip(); drawImageCover(c, feat.coverImg, fx + 8, fy + 8, fw - 16, fh - 16); c.restore(); }
    else if (feat) {
      const grad = c.createLinearGradient(fx, fy, fx + fw, fy + fh); grad.addColorStop(0, isDark ? '#2B2D42' : '#E05336'); grad.addColorStop(1, isDark ? '#1A1B26' : '#A92A18');
      roundRect(c, fx + 8, fy + 8, fw - 16, fh - 16, 10, grad);
      c.fillStyle = '#FFFFFF'; c.font = '700 20px "JetBrains Mono", monospace'; c.fillText('DESTAQUE DO PERÍODO', fx + 36, fy + 76);
      c.font = '700 50px "Fraunces", Georgia, serif'; wrapText(c, feat.title, fx + 36, fy + 225, fw - 72, 60, 4);
      c.font = '600 26px "Plus Jakarta Sans", sans-serif'; oneLine(c, showStats && feat.pages ? `${feat.author} • ${feat.pages} págs` : feat.author, fx + 36, fy + fh - 56, fw - 72);
    }

    const col1X = 95, col2X = 560, listY = 1020;
    c.fillStyle = muted; c.font = '600 28px "Plus Jakarta Sans", sans-serif'; const named = s.topAuthors.filter(a => a.count > 1), facts = b => [showStars && b.rating ? `★ ${oNum(b.rating, 1)}` : '', showStats ? daysTag(b) : ''].filter(Boolean).join(' • ');
    // sem autor repetido, a coluna mostra a nota e o tempo de cada livro ao lado
    const side = named.length ? named.map(a => ({ name: showStats ? `${a.name} (${a.count})` : a.name })) : s.topBooks.map(b => ({ name: facts(b) }));
    const sideX = named.length ? col1X : col2X, bookX = named.length ? col2X : col1X;
    c.fillText(named.length ? 'Autores mais lidos' : showStats ? 'Nota e tempo' : 'Minha nota', sideX, listY); c.fillText(s.totalBooks > 5 ? 'Os mais bem avaliados' : 'O que eu li', bookX, listY);
    c.fillStyle = fg; const listH = 1435 - 72 - (listY + 34), list = { size: 32, min: 24, gap: 20 };
    const num = (x, y, i) => { c.font = '800 34px "Plus Jakarta Sans", sans-serif'; c.fillText(String(i + 1), x, y); };
    const bookYs = fitList(c, s.topBooks.slice(0, 5).map(b => b.title), bookX + 44, listY + 36, 385, listH, list); bookYs.forEach((y, i) => num(bookX, y, i));
    if (named.length) fitList(c, side.slice(0, 5).map(a => a.name), sideX + 44, listY + 36, 385, listH, list).forEach((y, i) => num(sideX, y, i));
    else side.slice(0, 5).forEach((a, i) => fitText(c, a.name, sideX, bookYs[i], 430, 32, '"Plus Jakarta Sans", sans-serif', '700')); // nota e tempo na altura do livro

    const statY = 1435; c.fillStyle = muted; c.font = '600 28px "Plus Jakarta Sans", sans-serif';
    const pick = factPicker(s, 'day', ...(showStats ? [] : NUM_FACTS)), fG = pick('genres', 'fast', 'longest');
    if (showStats && s.totalPages) {
      c.fillText(`Páginas lidas (${s.totalBooks} ${s.totalBooks === 1 ? 'livro' : 'livros'})`, col1X, statY);
      c.fillStyle = fg; c.font = '800 84px "Plus Jakarta Sans", sans-serif'; c.fillText(s.totalPages.toLocaleString('pt-BR'), col1X, statY + 95);
    } else {
      const f = showStats ? pick('books') : pick('author', 'authors');
      c.fillText(f.id === 'author' ? 'Destaque em estante' : f.label, col1X, statY);
      c.fillStyle = fg; fitText(c, f.value, col1X, statY + 86, 430, f.value.length < 5 ? 84 : 54, '"Fraunces", serif', '700');
    }
    c.fillStyle = muted; c.font = '600 28px "Plus Jakarta Sans", sans-serif'; c.fillText(fG.label, col2X, statY);
    c.fillStyle = fg; if (fG.list?.length > 1) fitList(c, fG.list, col2X, statY + 24, 440, 170, { size: 44, min: 30, gap: 8, weight: '800' });
    else fitBox(c, fG.value, col2X, statY + 86, 440, 62, '"Plus Jakarta Sans", sans-serif', '800', { min: 34 });
    if (showStars && feat && feat.rating) drawStarRow(c, feat.rating, col1X, 1618, 34, accent, muted, 'left');
    else {
      const bits = [pick.only('best'), pick.only('month')].filter(Boolean).map(f => `${f.label}: ${f.value}`);
      c.fillStyle = muted; c.font = '600 24px "Plus Jakarta Sans", sans-serif'; c.fillText(bits.join(' • '), col1X, 1615);
    }

    c.save(); c.textAlign = 'left'; c.fillStyle = muted; c.font = '700 24px "JetBrains Mono", monospace';
    if (s.readerName) drawSignFooter(c, `${s.readerName.toUpperCase()} • ${s.heroStamp}`, 95, 1755, 36);
    else drawCleanText(c, s.periodShort.toUpperCase(), 95, 1755);
    drawRetroBookInlineRight(c, W - 95, 1757, isDark ? {
      boxTop: '#242422', boxBot: '#141413', boxBorder: 'rgba(245, 245, 240, 0.35)', bookFill: '#F5F5F0', spineColor: '#141413', bmTop: '#E8FF5A', bmBot: '#A3E635', retroColor: '#F5F5F0', bookGrad1: '#E8FF5A', bookGrad2: '#D9F99D'
    } : {
      boxTop: '#1A1A1A', boxBot: '#111111', boxBorder: '#111111', bookFill: '#EAEAE4', spineColor: '#111111', bmTop: '#F44322', bmBot: '#D63E28', retroColor: '#111111', bookGrad1: '#F44322', bookGrad2: '#D63E28'
    }); c.restore();
  }

  // TEMPLATE INDIVIDUAL 04: BILHETE HOLO
  function drawSingleBilheteHolo(c, s, showStats, showStars) {
    const b = s.singleBook, rm = getSingleReadingMetrics(b), f = singleFacts(b, showStats), lasted = f.items.find(x => x.id === 'dias');
    c.fillStyle = '#0A0A0C'; c.fillRect(0, 0, W, H);
    const tx = 130, tw = 820, topY = 175, topH = 680, botY = topY + topH, botH = 850;
    const holo = c.createLinearGradient(tx, topY, tx + tw, topY + topH);
    holo.addColorStop(0, '#BCEFFF'); holo.addColorStop(0.5, '#E4D8FF'); holo.addColorStop(1, '#F5F7C6');
    roundRect(c, tx, topY, tw, topH, 36, holo);
    [tx + 56, tx + tw - 56].forEach(hx => { c.fillStyle = '#0A0A0C'; c.beginPath(); c.arc(hx, topY + 52, 13, 0, Math.PI * 2); c.fill(); });
    drawGlobeWireframe(c, W / 2, topY + 76, 56, 20, '#18181B', 2.2);
    c.textAlign = 'center'; c.fillStyle = '#18181B'; c.font = '700 22px "JetBrains Mono", monospace';
    c.fillText(!f.read ? 'LEITURA EM ANDAMENTO' : lasted ? 'LEITURA CONCLUÍDA' : 'RETROBOOK', W / 2, topY + 145);
    c.strokeStyle = '#18181B'; c.lineWidth = 4; c.beginPath(); c.ellipse(W / 2, topY + 335, 305, 84, -0.1, 0, Math.PI * 2); c.stroke();
    fitText(c, f.read ? (lasted ? `LIDO EM ${lasted.v.toUpperCase()}` : 'LIVRO LIDO') : `${rm.pct}% LIDO`, W / 2, topY + 365, 500, 96, '"Plus Jakarta Sans", sans-serif', '800');
    [b.genreResolved && `+  ${b.genreResolved.toUpperCase()}  +`, f.best].filter(Boolean).forEach((t, i) => { c.font = '700 28px "Plus Jakarta Sans", sans-serif'; oneLine(c, t, W / 2, topY + 515 + i * 58, 700); });

    roundRect(c, tx, botY, tw, botH, 36, '#DCDDE1');
    c.fillStyle = '#0A0A0C'; c.beginPath(); c.arc(tx, botY, 24, 0, Math.PI * 2); c.fill(); c.beginPath(); c.arc(tx + tw, botY, 24, 0, Math.PI * 2); c.fill();
    c.save(); c.setLineDash([12, 10]); c.strokeStyle = '#9AA0A8'; c.lineWidth = 3; c.beginPath(); c.moveTo(tx + 34, botY); c.lineTo(tx + tw - 34, botY); c.stroke(); c.restore();
    drawBookCoverOrArt(c, b, tx + 52, botY + 60, 260, 380, '#1F1B18', '#4B475C', '#FAF9F6');

    c.textAlign = 'left'; c.fillStyle = '#14161A';
    const th = fullTitle(c, b.title, tx + 345, botY + 98, 425, 44, 4, '"Fraunces", Georgia, serif', '800', 28);
    c.fillStyle = '#4B5563'; c.font = '600 26px "Plus Jakarta Sans", sans-serif'; oneLine(c, b.author, tx + 345, botY + 102 + th, 425);
    if (showStars && f.read) drawStarRow(c, b.rating, tx + 345, botY + 420, 34, '#14161A', '#B4B8C0', 'left');
    if (!f.read) drawCanvasProgressBar(c, tx + 52, botY + 470, tw - 104, 18, rm.pct, '#B7BBC2', '#14161A');
    const facts = takeFacts(f, 4, 'genero', ...(f.read ? ['dias'] : [])), half = (tw - 104 - 24) / 2, fy = botY + (f.read ? 510 : 532);
    facts.forEach((x, i) => {
      const fx = tx + 52 + (i % 2) * (half + 24), y = fy + (facts.length > 2 ? 0 : 40) + Math.floor(i / 2) * 104;
      c.fillStyle = '#555A64'; c.font = '700 18px "JetBrains Mono", monospace'; oneLine(c, x.k.toUpperCase(), fx, y, half);
      c.fillStyle = '#14161A'; fitBox(c, x.v, fx, y + 46, half, 38, '"Plus Jakarta Sans", sans-serif', '800', { min: 22 });
    });
    drawChecker(c, tx + 52, botY + botH - 120, 10, 4, 15, '#14161A', 'transparent'); drawBarcode(c, tx + 235, botY + botH - 120, 320, 58, '#14161A');
    c.save(); c.strokeStyle = '#14161A'; c.lineWidth = 2.5; c.beginPath(); c.arc(tx + tw - 105, botY + botH - 90, 48, 0, Math.PI * 2); c.stroke();
    c.textAlign = 'center'; c.fillStyle = '#14161A'; c.font = '800 18px "JetBrains Mono", monospace';
    c.fillText(rm.isReading ? 'LENDO' : 'LIDO', tx + tw - 105, botY + botH - 94);
    c.fillText(f.read ? String(f.year || '✓') : 'AGORA', tx + tw - 105, botY + botH - 70); c.restore();
    drawRetroBookLogoPill(c, W / 2, H - 76, s.readerName, {
      pillBg: '#191B20', pillBorder: 'rgba(228, 216, 255, 0.48)', nameColor: '#D1D5DB', boxTop: '#24262E', boxBot: '#111215', boxBorder: 'rgba(188, 239, 255, 0.5)',
      bookFill: '#F8FAFC', spineColor: '#111215', bmTop: '#BCEFFF', bmBot: '#E4D8FF', retroColor: '#F8FAFC', bookGrad1: '#BCEFFF', bookGrad2: '#E4D8FF'
    });
  }
// RENDERIZADORES EXCLUSIVOS (9 LIVROS ESPECIAIS 9:16 — CONCLUÍDO & LENDO)
  function formatSpecialDateTag(book) {
    const rm = getSingleReadingMetrics(book);
    if (rm.isReading) return rm.startTag ? `INÍCIO ${rm.startTag}` : 'EM ANDAMENTO';
    const raw = (book && book.dateFormatted) ? String(book.dateFormatted).trim() : '';
    const p = parseDateFlexible(raw);
    if (p) return `${String(p.day).padStart(2, '0')} ${MONTHS_SHORT[p.month].toUpperCase()} ${p.year}`;
    if (raw) return raw.toUpperCase();
    return book && book.year ? String(book.year) : 'CONCLUÍDO';
  }
  function getSpecialStatsCols(book, spec) {
    const rm = getSingleReadingMetrics(book);
    if (rm.isReading) return [{ val: rm.progressText, lbl: 'PÁGINAS' }, { val: `${rm.pct}%`, lbl: 'PROGRESSO' }, { val: rm.days > 0 ? `${rm.days} DIAS` : (rm.startTag || 'EM CURSO'), lbl: rm.days > 0 ? 'LENDO HÁ' : (rm.startTag ? 'INÍCIO' : 'STATUS') }];
    const pages = Number(book?.pages || spec?.pages || 0);
    if (rm.days > 0 && pages > 0) return [{ val: String(pages), lbl: 'PÁGINAS' }, { val: `${rm.days} DIAS`, lbl: 'DURAÇÃO' }, { val: `${Math.max(1, Math.round(pages / rm.days))}/DIA`, lbl: 'RITMO' }];
    return [{ val: pages ? String(pages) : '—', lbl: 'PÁGINAS' }, { val: formatSpecialDateTag(book), lbl: 'CONCLUÍDO' }, { val: '100%', lbl: 'STATUS' }];
  }
  function drawSpecialCoverFit(c, sourceImg, bgColor = '#1A0505', isLightMist = false, targetW = W, targetH = H) {
    if (isLightMist) {
      const mist = c.createRadialGradient(targetW / 2, targetH * 0.42, 80, targetW / 2, targetH * 0.45, Math.max(targetW, targetH) * 0.85);
      mist.addColorStop(0, '#F1F3F1'); mist.addColorStop(0.55, '#DFE3E0'); mist.addColorStop(1, '#CBD1CD');
      c.fillStyle = mist;
    } else c.fillStyle = bgColor;
    c.fillRect(0, 0, targetW, targetH);
    if (!sourceImg || !sourceImg.complete || sourceImg.naturalWidth === 0) return;
    c.save(); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
    const imgRatio = sourceImg.naturalWidth / sourceImg.naturalHeight, canvasRatio = targetW / targetH;
    let dw = targetW, dh = targetH, dx = 0, dy = 0;
    if (imgRatio > canvasRatio) { dw = targetH * imgRatio; dx = (targetW - dw) / 2; }
    else { dh = targetW / imgRatio; dy = (targetH - dh) / 2; }
    c.drawImage(sourceImg, dx, dy, dw, dh);
    c.restore();
  }
  function drawSpecialBrand(c, x, y, scaleFactor, theme, readerName = '') {
    c.save();
    const retroSz = Math.round(24 * scaleFactor), bookSz = Math.round(24 * scaleFactor);
    const retroFont = `italic 600 ${retroSz}px "Fraunces", Georgia, serif`, bookFont = `800 ${bookSz}px "Plus Jakarta Sans", sans-serif`;
    c.font = retroFont; const wRetro = c.measureText('Retro').width;
    c.font = bookFont; const wBook = c.measureText('Book').width;
    const prefix = readerName ? `${readerName} • ` : '';
    c.font = `700 ${Math.round(18 * scaleFactor)}px "JetBrains Mono", monospace`;
    const avSz = Math.round(26 * scaleFactor), wAv = signW(prefix, avSz);
    const wPre = prefix ? c.measureText(prefix).width : 0, iconSize = Math.round(26 * scaleFactor), gap = Math.round(8 * scaleFactor), totalW = wAv + wPre + iconSize + gap + wRetro + wBook;
    let curX = x - totalW / 2;
    if (wAv) { drawSignAvatar(c, curX, y - Math.round(6 * scaleFactor), avSz); curX += wAv; }
    if (prefix) { c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.fillStyle = theme.retroCol; drawCleanText(c, prefix, curX, y - Math.round(1 * scaleFactor)); curX += wPre; }
    const sc = iconSize / 64;
    c.save(); c.translate(curX, y - Math.round(18 * scaleFactor)); c.scale(sc, sc);
    roundRect(c, 0, 0, 64, 64, 15, theme.boxBg, theme.boxBorder, 2.4);
    c.fillStyle = theme.pagesCol;
    c.beginPath(); c.moveTo(16, 18); c.bezierCurveTo(22, 18, 28, 20.5, 32, 25); c.bezierCurveTo(36, 20.5, 42, 18, 48, 18);
    c.lineTo(48, 46); c.bezierCurveTo(42, 46, 36, 48, 32, 52.5); c.bezierCurveTo(28, 48, 22, 46, 16, 46); c.closePath(); c.fill();
    c.fillStyle = theme.bmCol; c.beginPath(); c.moveTo(39, 13); c.lineTo(47, 13); c.lineTo(47, 29); c.lineTo(43, 25.5); c.lineTo(39, 29); c.closePath(); c.fill();
    c.restore();
    c.textAlign = 'left'; c.textBaseline = 'alphabetic';
    const tx = curX + iconSize + gap;
    c.font = retroFont; c.fillStyle = theme.retroCol; drawCleanText(c, 'Retro', tx, y);
    c.font = bookFont; c.fillStyle = theme.bookCol; drawCleanText(c, 'Book', tx + wRetro, y);
    c.restore();
  }
  function drawSpacedGeometricText(c, text, centerX, y, font, letterSpacing, fillStyle, glowColor = 'rgba(0, 0, 0, 0.85)') { text = globalThis.rbT ? rbT(text) : text;
    c.save(); c.font = font; c.textBaseline = 'alphabetic'; c.textAlign = 'left';
    const chars = String(text).split(''), widths = chars.map(ch => c.measureText(ch).width);
    const totalW = widths.reduce((a, w) => a + w, 0) + letterSpacing * Math.max(0, chars.length - 1);
    let curX = centerX - totalW / 2;
    c.shadowColor = glowColor; c.shadowBlur = 18; c.shadowOffsetY = 4; c.fillStyle = fillStyle;
    chars.forEach((ch, idx) => { c.fillText(ch, curX, y); curX += widths[idx] + letterSpacing; });
    c.restore();
  }
  function drawSpacedMetallicText(c, text, centerX, y, font, letterSpacing, fillStyle, strokeStyle = '#B8924A', strokeWidth = 2.4) { text = globalThis.rbT ? rbT(text) : text;
    c.save(); c.font = font; c.textBaseline = 'alphabetic'; c.textAlign = 'left';
    const chars = String(text).split(''), widths = chars.map(ch => c.measureText(ch).width);
    const totalW = widths.reduce((a, w) => a + w, 0) + letterSpacing * Math.max(0, chars.length - 1);
    let curX = centerX - totalW / 2;
    chars.forEach((ch, idx) => {
      if (strokeStyle && strokeWidth > 0) { c.save(); c.strokeStyle = strokeStyle; c.lineWidth = strokeWidth; c.lineJoin = 'round'; c.strokeText(ch, curX, y); c.restore(); }
      c.save(); c.shadowColor = 'rgba(255, 255, 255, 0.55)'; c.shadowBlur = 10; c.shadowOffsetY = 2; c.fillStyle = fillStyle; c.fillText(ch, curX, y); c.restore();
      curX += widths[idx] + letterSpacing;
    });
    c.restore();
  }
  function measureSpacedWidth(c, text, font, letterSpacing) {
    c.save(); c.font = font;
    const chars = String(text).split(''), total = chars.reduce((acc, ch) => acc + c.measureText(ch).width, 0) + letterSpacing * Math.max(0, chars.length - 1);
    c.restore(); return total;
  }
  function getMatchedSpacing(c, text, font, targetWidth) {
    c.save(); c.font = font;
    const chars = String(text).split(''), rawWidth = chars.reduce((acc, ch) => acc + c.measureText(ch).width, 0);
    c.restore(); return Math.max(4, (targetWidth - rawWidth) / Math.max(1, chars.length - 1));
  }
  function getSpecialSimpleLayout(showStats, showStars) {
    if (showStats && showStars) return { sF: 40, sY: 1550, stF: 36, stL: 14, stY: 1626, mF: 17, mY: 1702, rS: 31, rY: 1748, dY: 1782, bY: 1844, bSc: 1.04 };
    if (showStats && !showStars) return { sF: 48, sY: 1560, stF: 44, stL: 16, stY: 1656, mF: 20, mY: 1742, rS: 0, rY: 0, dY: 1778, bY: 1844, bSc: 1.08 };
    if (!showStats && showStars) return { sF: 50, sY: 1564, stF: 0, stL: 0, stY: 0, mF: 21, mY: 1632, rS: 42, rY: 1704, dY: 1756, bY: 1834, bSc: 1.1 };
    return { sF: 56, sY: 1592, stF: 0, stL: 0, stY: 0, mF: 23, mY: 1666, rS: 0, rY: 0, dY: 1726, bY: 1816, bSc: 1.14 };
  }

  function drawSpecialPrincipeCruel(c, s, spec, showStats, showStars) {
    const b = s.singleBook || {}, rm = getSingleReadingMetrics(b), art = getSpecialArtImgSync(spec, false);
    drawSpecialCoverFit(c, art, '#FFFFFF');
    const authorTxt = (b.author || spec.author).toUpperCase(), fontSize = 46, boxH = 92, boxY = 38;
    c.save(); c.font = `800 ${fontSize}px "Cinzel", Georgia, serif`;
    const boxW = Math.min(W - 48, Math.round(Math.min(W - 160, c.measureText(authorTxt).width) + 112)), boxX = (W - boxW) / 2;
    c.shadowColor = 'rgba(0, 0, 0, 0.12)'; c.shadowBlur = 18; c.shadowOffsetY = 6;
    roundRect(c, boxX, boxY, boxW, boxH, boxH / 2, 'rgba(255, 255, 255, 0.97)', '#B47B18', 2.6);
    c.shadowColor = 'transparent'; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillStyle = '#141416';
    fitText(c, authorTxt, W / 2, boxY + 62, boxW - 48, fontSize, '"Cinzel", Georgia, serif', '800');
    c.restore();

    const fade = c.createLinearGradient(0, 1485, 0, 1565);
    fade.addColorStop(0, 'rgba(255, 255, 255, 0)'); fade.addColorStop(1, 'rgba(255, 255, 255, 0.96)');
    c.fillStyle = fade; c.fillRect(0, 1485, W, 80); c.fillStyle = 'rgba(255, 255, 255, 0.96)'; c.fillRect(0, 1565, W, H - 1565);

    const ly = getSpecialSimpleLayout(showStats, showStars);
    c.save(); c.textAlign = 'center'; c.textBaseline = 'alphabetic';
    c.fillStyle = '#047857'; c.font = `900 ${ly.sF}px "Cinzel", Georgia, serif`; drawCleanText(c, rm.statusBanner, W / 2, ly.sY);
    if (rm.isReading) drawCanvasProgressBar(c, 250, ly.sY + 14, W - 500, 12, rm.pct, 'rgba(180, 123, 24, 0.18)', '#047857');
    if (showStats) {
      const cols = getSpecialStatsCols(b, spec), colW = 290, startX = W / 2 - colW, stBaseY = rm.isReading ? (ly.stY + 10) : ly.stY;
      cols.forEach((col, i) => {
        const cx = startX + i * colW;
        c.fillStyle = '#141416'; fitText(c, col.val, cx, stBaseY, 260, ly.stF, '"Cinzel", Georgia, serif', '800');
        c.fillStyle = '#9A6B19'; c.font = `800 ${ly.stL}px "JetBrains Mono", monospace`; drawCleanText(c, col.lbl, cx, stBaseY + Math.round(ly.stF * 0.64));
        if (i < 2) { c.strokeStyle = 'rgba(180, 123, 24, 0.45)'; c.lineWidth = 2; c.beginPath(); c.moveTo(cx + colW / 2, stBaseY - Math.round(ly.stF * 0.80)); c.lineTo(cx + colW / 2, stBaseY + Math.round(ly.stF * 0.68)); c.stroke(); }
      });
    }
    c.fillStyle = '#9A6B19'; c.font = `800 ${ly.mF}px "JetBrains Mono", monospace`;
    drawCleanText(c, `${(b.genreResolved || spec.genre).toUpperCase()} • ${rm.isReading ? `${rm.pct}% LIDO` : formatSpecialDateTag(b)}`, W / 2, ly.mY);
    if (showStars) drawStarRow(c, b.rating, W / 2, ly.rY, ly.rS, '#B47B18', 'rgba(20, 20, 22, 0.18)', 'center');
    c.strokeStyle = 'rgba(180, 123, 24, 0.45)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(220, ly.dY); c.lineTo(W - 220, ly.dY); c.stroke();
    drawSpecialBrand(c, W / 2, ly.bY, ly.bSc, { boxBg: '#111115', boxBorder: '#B47B18', pagesCol: '#FFFFFF', bmCol: '#059669', retroCol: '#141417', bookCol: '#047857' }, s.readerName);
    c.restore();
  }

  function drawReiPerversoOrnament(c, y, scale = 1) {
    c.save(); c.translate(W / 2, y); c.scale(scale, scale);
    const grad = c.createLinearGradient(-150, 0, 150, 0);
    grad.addColorStop(0, 'rgba(94, 234, 212, 0)'); grad.addColorStop(0.25, 'rgba(250, 204, 21, 0.55)');
    grad.addColorStop(0.5, 'rgba(250, 204, 21, 0.95)'); grad.addColorStop(0.75, 'rgba(250, 204, 21, 0.55)'); grad.addColorStop(1, 'rgba(94, 234, 212, 0)');
    c.strokeStyle = grad; c.lineWidth = 1.8;
    c.beginPath(); c.moveTo(-145, 0); c.lineTo(-34, 0); c.moveTo(34, 0); c.lineTo(145, 0); c.stroke();
    c.fillStyle = '#5EEAD4'; c.beginPath(); c.arc(-44, 0, 3, 0, Math.PI * 2); c.arc(44, 0, 3, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#FACC15'; c.lineWidth = 1.6;
    c.beginPath(); c.moveTo(0, -13); c.lineTo(13, 0); c.lineTo(0, 13); c.lineTo(-13, 0); c.closePath(); c.stroke();
    c.fillStyle = '#FACC15'; c.beginPath(); c.moveTo(0, -6.5); c.lineTo(6.5, 0); c.lineTo(0, 6.5); c.lineTo(-6.5, 0); c.closePath(); c.fill();
    c.restore();
  }
  function drawSpecialReiPerverso(c, s, spec, showStats, showStars) {
    const b = s.singleBook || {}, rm = getSingleReadingMetrics(b), art = getSpecialArtImgSync(spec, false);
    const baseGrad = c.createLinearGradient(0, 0, 0, H);
    baseGrad.addColorStop(0.0, '#092B33'); baseGrad.addColorStop(0.45, '#061D24'); baseGrad.addColorStop(1.0, '#030E12');
    c.fillStyle = baseGrad; c.fillRect(0, 0, W, H);
    if (art && art.complete && art.naturalWidth > 0) drawSpecialCoverFit(c, art, '#061D24');

    c.save(); c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillStyle = '#062932';
    fitText(c, (b.author || spec.author).toUpperCase(), W / 2, 98, W - 120, 50, '"Cinzel", Georgia, serif', '800');
    c.restore();

    const overlay = c.createLinearGradient(0, 1180, 0, H);
    overlay.addColorStop(0, 'rgba(4, 22, 27, 0)'); overlay.addColorStop(0.35, 'rgba(4, 18, 23, 0.82)'); overlay.addColorStop(1, 'rgba(3, 12, 16, 0.96)');
    c.fillStyle = overlay; c.fillRect(0, 1180, W, H - 1180);

    const dividerY = 1796, brandY = 1848, bottomAnchor = dividerY - 24;
    let ly;
    if (!showStats && !showStars) {
      const oSc = 1.24, sF = rm.isReading ? 60 : 68, lGap = 12, mF = 29, g1 = 24, g2 = 22, pH = rm.isReading ? 28 : 0;
      const blockH = 28 + g1 + sF + lGap + sF + pH + g2 + mF, startY = bottomAnchor - blockH;
      const oY = Math.round(startY + 14), s1Y = Math.round(oY + 14 + g1 + sF * 0.82), s2Y = Math.round(s1Y + sF + lGap);
      const pY = Math.round(s2Y + sF * 0.24 + 14), mY = Math.round(s2Y + sF * 0.24 + pH + g2 + mF * 0.8);
      ly = { splitStatus: true, oY, oSc, sF, s1Y, s2Y, sY: s1Y, pY, stF: 0, stLF: 0, stVY: 0, stLY: 0, mF, mY, rS: 0, rY: 0, bSc: 1.06 };
    } else if (showStats && !showStars) {
      const oSc = 1.16, sF = rm.isReading ? 48 : 52, stF = rm.isReading ? 46 : 52, stLF = 18, mF = 25, g1 = 20, g2 = 24, g3 = 24, pH = rm.isReading ? 26 : 0;
      const statsH = stF + 9 + stLF, blockH = 26 + g1 + sF + pH + g2 + statsH + g3 + mF, startY = bottomAnchor - blockH;
      const oY = Math.round(startY + 13), sY = Math.round(oY + 13 + g1 + sF * 0.82), pY = Math.round(sY + 16);
      const stVY = Math.round(sY + sF * 0.22 + pH + g2 + stF * 0.82), stLY = Math.round(stVY + 9 + stLF), mY = Math.round(stLY + g3 + mF * 0.82);
      ly = { splitStatus: false, oY, oSc, sF, sY, pY, stF, stLF, stVY, stLY, mF, mY, rS: 0, rY: 0, bSc: 1.03 };
    } else if (!showStats && showStars) {
      const oSc = 1.18, sF = rm.isReading ? 52 : 56, mF = 26, rS = 52, g1 = 22, g2 = 22, g3 = 24, pH = rm.isReading ? 26 : 0;
      const blockH = 26 + g1 + sF + pH + g2 + mF + g3 + rS, startY = bottomAnchor - blockH;
      const oY = Math.round(startY + 13), sY = Math.round(oY + 13 + g1 + sF * 0.82), pY = Math.round(sY + 16);
      const mY = Math.round(sY + sF * 0.22 + pH + g2 + mF * 0.82), rY = Math.round(mY + mF * 0.22 + g3 + rS * 0.82);
      ly = { splitStatus: false, oY, oSc, sF, sY, pY, stF: 0, stLF: 0, stVY: 0, stLY: 0, mF, mY, rS, rY, bSc: 1.04 };
    } else {
      const oSc = 1.10, sF = rm.isReading ? 42 : 46, stF = rm.isReading ? 42 : 48, stLF = 16, mF = 22, rS = rm.isReading ? 34 : 38, g1 = 16, g2 = 20, g3 = 20, g4 = 16, pH = rm.isReading ? 24 : 0;
      const statsH = stF + 8 + stLF, blockH = 24 + g1 + sF + pH + g2 + statsH + g3 + mF + g4 + rS, startY = bottomAnchor - blockH;
      const oY = Math.round(startY + 12), sY = Math.round(oY + 12 + g1 + sF * 0.82), pY = Math.round(sY + 14);
      const stVY = Math.round(sY + sF * 0.22 + pH + g2 + stF * 0.82), stLY = Math.round(stVY + 8 + stLF), mY = Math.round(stLY + g3 + mF * 0.82), rY = Math.round(mY + mF * 0.22 + g4 + rS * 0.82);
      ly = { splitStatus: false, oY, oSc, sF, sY, pY, stF, stLF, stVY, stLY, mF, mY, rS, rY, bSc: 1.01 };
    }

    c.save(); c.textAlign = 'center'; c.textBaseline = 'alphabetic';
    drawReiPerversoOrnament(c, ly.oY, ly.oSc);
    c.fillStyle = '#FFFFFF'; c.font = `900 ${ly.sF}px "Cinzel", Georgia, serif`;
    if (ly.splitStatus) {
      const lns = rm.isReading ? ['LEITURA EM', 'ANDAMENTO'] : ['LEITURA', 'CONCLUÍDA'];
      drawCleanText(c, lns[0], W / 2, ly.s1Y); drawCleanText(c, lns[1], W / 2, ly.s2Y);
    } else drawCleanText(c, rm.statusBanner, W / 2, ly.sY);

    if (rm.isReading) drawCanvasProgressBar(c, 250, ly.pY, W - 500, 12, rm.pct, 'rgba(94, 234, 212, 0.20)', '#FACC15');

    if (showStats) {
      const cols = getSpecialStatsCols(b, spec), colW = 310, startX = W / 2 - colW;
      cols.forEach((col, i) => {
        const cx = startX + i * colW;
        c.fillStyle = '#FFFFFF'; fitText(c, col.val, cx, ly.stVY, 280, ly.stF, '"Cinzel", Georgia, serif', '800');
        c.fillStyle = '#5EEAD4'; c.font = `800 ${ly.stLF}px "JetBrains Mono", monospace`; drawCleanText(c, col.lbl, cx, ly.stLY);
        if (i < 2) { c.strokeStyle = 'rgba(94, 234, 212, 0.26)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(cx + colW / 2, ly.stVY - Math.round(ly.stF * 0.78)); c.lineTo(cx + colW / 2, ly.stLY + 3); c.stroke(); }
      });
    }
    c.fillStyle = '#99F6E4'; c.font = `800 ${ly.mF}px "JetBrains Mono", monospace`;
    drawCleanText(c, `${(b.genreResolved || spec.genre).toUpperCase()} • ${rm.isReading ? `${rm.pct}% LIDO` : formatSpecialDateTag(b)}`, W / 2, ly.mY);
    if (showStars) drawStarRow(c, b.rating, W / 2, ly.rY, ly.rS, '#FACC15', 'rgba(255, 255, 255, 0.18)', 'center');

    c.strokeStyle = 'rgba(94, 234, 212, 0.24)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(220, dividerY); c.lineTo(W - 220, dividerY); c.stroke();
    drawSpecialBrand(c, W / 2, brandY, ly.bSc, { boxBg: '#071D22', boxBorder: 'rgba(250, 204, 21, 0.55)', pagesCol: '#FFFFFF', bmCol: '#2DD4BF', retroCol: '#F5F5F3', bookCol: '#5EEAD4' }, s.readerName);
    c.restore();
  }

  function drawSpecialDorianGray(c, s, spec, showStats, showStars) {
    const b = s.singleBook || {}, rm = getSingleReadingMetrics(b), art = getSpecialArtImgSync(spec, false);
    drawSpecialCoverFit(c, art, '#070709');

    const overlay = c.createLinearGradient(0, 1160, 0, H);
    overlay.addColorStop(0, 'rgba(7, 7, 9, 0)'); overlay.addColorStop(0.28, 'rgba(7, 7, 9, 0.72)'); overlay.addColorStop(1, 'rgba(7, 7, 9, 0.92)');
    c.fillStyle = overlay; c.fillRect(0, 1160, W, H - 1160);

    const lineY = 1324, ruleGrad = c.createLinearGradient(220, lineY, W - 220, lineY);
    ruleGrad.addColorStop(0, 'rgba(216, 164, 127, 0.08)'); ruleGrad.addColorStop(0.5, 'rgba(216, 164, 127, 0.85)'); ruleGrad.addColorStop(1, 'rgba(216, 164, 127, 0.08)');
    c.strokeStyle = ruleGrad; c.lineWidth = 2; c.beginPath(); c.moveTo(220, lineY); c.lineTo(W - 220, lineY); c.stroke();

    const blocks = [], topStart = 1352, bottomLimit = 1762, dividerY = 1780, brandY = 1838;
    if (!showStats && !showStars) {
      blocks.push({ type: 'title', font: 54, height: 62 }, { type: 'author', font: 34, height: 42 }, { type: 'status', font: 52, height: 60 });
      if (rm.isReading) blocks.push({ type: 'progress', height: 24 });
      blocks.push({ type: 'meta', font: 23, height: 32 });
    } else if (showStats && !showStars) {
      blocks.push({ type: 'title', font: 44, height: 50 }, { type: 'author', font: 28, height: 34 }, { type: 'status', font: 42, height: 48 });
      if (rm.isReading) blocks.push({ type: 'progress', height: 22 });
      blocks.push({ type: 'stats', font: rm.isReading ? 40 : 44, lblFont: 15, height: 74 }, { type: 'meta', font: 19, height: 28 });
    } else if (!showStats && showStars) {
      blocks.push({ type: 'title', font: 46, height: 52 }, { type: 'author', font: 30, height: 36 }, { type: 'status', font: 44, height: 50 });
      if (rm.isReading) blocks.push({ type: 'progress', height: 22 });
      blocks.push({ type: 'meta', font: 20, height: 28 }, { type: 'stars', size: 44, height: 52 });
    } else {
      blocks.push({ type: 'title', font: rm.isReading ? 34 : 36, height: rm.isReading ? 38 : 42 }, { type: 'author', font: rm.isReading ? 21 : 23, height: rm.isReading ? 26 : 28 }, { type: 'status', font: rm.isReading ? 31 : 33, height: rm.isReading ? 36 : 39 });
      if (rm.isReading) blocks.push({ type: 'progress', height: 20 });
      blocks.push({ type: 'stats', font: rm.isReading ? 32 : 35, lblFont: 13, height: rm.isReading ? 58 : 64 }, { type: 'meta', font: 16, height: 22 }, { type: 'stars', size: rm.isReading ? 26 : 28, height: rm.isReading ? 31 : 34 });
    }

    const totalH = blocks.reduce((acc, bl) => acc + bl.height, 0), gap = Math.max(10, Math.floor((bottomLimit - topStart - totalH) / Math.max(1, blocks.length - 1)));
    let cursorY = topStart + blocks[0].height * 0.78;
    const ly = { titleFont: 0, titleY: 0, authorFont: 0, authorY: 0, statusFont: 0, statusY: 0, progressY: 0, statsFont: 0, statsLblFont: 0, statsY: 0, metaFont: 0, metaY: 0, starsSize: 0, starsY: 0, brandScale: (!showStats && !showStars) ? 1.08 : ((!showStats || !showStars) ? 1.03 : 0.98) };
    blocks.forEach((bl, idx) => {
      if (idx > 0) cursorY += (blocks[idx - 1].height * 0.42) + (gap * (bl.type === 'author' ? 0.55 : 1)) + (bl.height * 0.52);
      if (bl.type === 'title') { ly.titleFont = bl.font; ly.titleY = Math.round(cursorY); }
      else if (bl.type === 'author') { ly.authorFont = bl.font; ly.authorY = Math.round(cursorY); }
      else if (bl.type === 'status') { ly.statusFont = bl.font; ly.statusY = Math.round(cursorY); }
      else if (bl.type === 'progress') { ly.progressY = Math.round(cursorY - 8); }
      else if (bl.type === 'stats') { ly.statsFont = bl.font; ly.statsLblFont = bl.lblFont; ly.statsY = Math.round(cursorY); }
      else if (bl.type === 'meta') { ly.metaFont = bl.font; ly.metaY = Math.round(cursorY); }
      else if (bl.type === 'stars') { ly.starsSize = bl.size; ly.starsY = Math.round(cursorY); }
    });

    c.save(); c.textAlign = 'center'; c.textBaseline = 'alphabetic';
    c.fillStyle = '#FFFFFF'; fitText(c, b.title || spec.title, W / 2, ly.titleY, W - 120, ly.titleFont, '"Cinzel", Georgia, serif', '800');
    c.fillStyle = '#D8A47F'; fitText(c, (b.author || spec.author).toUpperCase(), W / 2, ly.authorY, W - 140, ly.authorFont, '"Cinzel", Georgia, serif', '700');
    c.fillStyle = '#D8A47F'; c.font = `900 ${ly.statusFont}px "Cinzel", Georgia, serif`; drawCleanText(c, rm.statusBanner, W / 2, ly.statusY);
    if (rm.isReading) drawCanvasProgressBar(c, 250, ly.progressY, W - 500, 12, rm.pct, 'rgba(216, 164, 127, 0.20)', '#D8A47F');

    if (showStats) {
      const cols = getSpecialStatsCols(b, spec), colW = 295, startX = W / 2 - colW;
      cols.forEach((col, i) => {
        const cx = startX + i * colW;
        c.fillStyle = '#FFFFFF'; fitText(c, col.val, cx, ly.statsY, 270, ly.statsFont, '"Cinzel", Georgia, serif', '800');
        c.fillStyle = '#D8A47F'; c.font = `800 ${ly.statsLblFont}px "JetBrains Mono", monospace`; drawCleanText(c, col.lbl, cx, ly.statsY + Math.round(ly.statsFont * 0.64));
        if (i < 2) { c.strokeStyle = 'rgba(216, 164, 127, 0.32)'; c.lineWidth = 2; c.beginPath(); c.moveTo(cx + colW / 2, ly.statsY - Math.round(ly.statsFont * 0.78)); c.lineTo(cx + colW / 2, ly.statsY + Math.round(ly.statsFont * 0.70)); c.stroke(); }
      });
    }
    c.fillStyle = '#C7C5C0'; c.font = `800 ${ly.metaFont}px "JetBrains Mono", monospace`;
    drawCleanText(c, `${(b.genreResolved || spec.genre).toUpperCase()} • ${rm.isReading ? `${rm.pct}% LIDO` : formatSpecialDateTag(b)}`, W / 2, ly.metaY);
    if (showStars) drawStarRow(c, b.rating, W / 2, ly.starsY, ly.starsSize, '#D8A47F', 'rgba(255, 255, 255, 0.18)', 'center');

    c.strokeStyle = 'rgba(216, 164, 127, 0.28)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(220, dividerY); c.lineTo(W - 220, dividerY); c.stroke();
    drawSpecialBrand(c, W / 2, brandY, ly.brandScale, { boxBg: '#141418', boxBorder: 'rgba(216, 164, 127, 0.55)', pagesCol: '#FFFFFF', bmCol: '#D8A47F', retroCol: '#F5F5F3', bookCol: '#D8A47F' }, s.readerName);
    c.restore();
  }

  function drawSpecialMetamorfose(c, s, spec, showStats, showStars) {
    const b = s.singleBook || {}, rm = getSingleReadingMetrics(b), art = getSpecialArtImgSync(spec, false);
    drawSpecialCoverFit(c, art, '#09090B');
    c.save(); c.textAlign = 'center'; c.textBaseline = 'alphabetic';
    c.font = '800 48px "Cinzel", Georgia, serif'; c.shadowColor = 'rgba(0,0,0,0.85)'; c.shadowBlur = 16; c.shadowOffsetY = 4; c.fillStyle = '#F9FAFB';
    c.fillText((b.author || spec.author).toUpperCase(), W / 2, 96); c.restore();

    const fade = c.createLinearGradient(0, 1475, 0, 1565);
    fade.addColorStop(0, 'rgba(9, 9, 11, 0)'); fade.addColorStop(1, 'rgba(9, 9, 11, 0.88)');
    c.fillStyle = fade; c.fillRect(0, 1475, W, 90); c.fillStyle = 'rgba(9, 9, 11, 0.88)'; c.fillRect(0, 1565, W, H - 1565);

    const ly = getSpecialSimpleLayout(showStats, showStars);
    c.save(); c.textAlign = 'center'; c.textBaseline = 'alphabetic';
    c.fillStyle = '#F9FAFB'; c.font = `900 ${ly.sF}px "Cinzel", Georgia, serif`; drawCleanText(c, rm.statusBanner, W / 2, ly.sY);
    if (rm.isReading) drawCanvasProgressBar(c, 250, ly.sY + 14, W - 500, 12, rm.pct, 'rgba(255, 255, 255, 0.16)', '#F4F4F5');
    if (showStats) {
      const cols = getSpecialStatsCols(b, spec), colW = 290, startX = W / 2 - colW, stBaseY = rm.isReading ? (ly.stY + 10) : ly.stY;
      cols.forEach((col, i) => {
        const cx = startX + i * colW;
        c.fillStyle = '#FFFFFF'; fitText(c, col.val, cx, stBaseY, 260, ly.stF, '"Cinzel", Georgia, serif', '800');
        c.fillStyle = '#A1A1AA'; c.font = `800 ${ly.stL}px "JetBrains Mono", monospace`; drawCleanText(c, col.lbl, cx, stBaseY + Math.round(ly.stF * 0.64));
        if (i < 2) { c.strokeStyle = 'rgba(255, 255, 255, 0.24)'; c.lineWidth = 2; c.beginPath(); c.moveTo(cx + colW / 2, stBaseY - Math.round(ly.stF * 0.80)); c.lineTo(cx + colW / 2, stBaseY + Math.round(ly.stF * 0.68)); c.stroke(); }
      });
    }
    c.fillStyle = '#D4D4D8'; c.font = `800 ${ly.mF}px "JetBrains Mono", monospace`;
    drawCleanText(c, `${(b.genreResolved || spec.genre).toUpperCase()} • ${rm.isReading ? `${rm.pct}% LIDO` : formatSpecialDateTag(b)}`, W / 2, ly.mY);
    if (showStars) drawStarRow(c, b.rating, W / 2, ly.rY, ly.rS, '#F4F4F5', 'rgba(255, 255, 255, 0.18)', 'center');
    c.strokeStyle = 'rgba(255, 255, 255, 0.22)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(220, ly.dY); c.lineTo(W - 220, ly.dY); c.stroke();
    drawSpecialBrand(c, W / 2, ly.bY, ly.bSc, { boxBg: '#18181B', boxBorder: 'rgba(255,255,255,0.45)', pagesCol: '#FFFFFF', bmCol: '#E4E4E7', retroCol: '#F4F4F5', bookCol: '#A1A1AA' }, s.readerName);
    c.restore();
  }

function drawSpecialJogosVorazesDark(c, s, spec, showStats, showStars) {
    const b = s.singleBook || {}, rm = getSingleReadingMetrics(b), art = getSpecialArtImgSync(spec, false), is3 = spec.titleLines.length === 3;
    drawSpecialCoverFit(c, art, '#1A0505');
    drawSpacedGeometricText(c, (b.author || spec.author).toUpperCase(), W / 2, 92, '800 44px "Orbitron", "Chakra Petch", sans-serif', 9, '#FFFFFF', 'rgba(0, 0, 0, 0.92)');

    const fc = spec.fadeColor || 'rgba(16, 4, 4, 0.90)';
    const fade = c.createLinearGradient(0, 1340, 0, 1480);
    fade.addColorStop(0, 'rgba(16, 4, 4, 0)'); fade.addColorStop(1, fc);
    c.fillStyle = fade; c.fillRect(0, 1340, W, 140); c.fillStyle = fc; c.fillRect(0, 1480, W, H - 1480);

    let ly;
    if (is3) {
      ly = (showStats && showStars) ? { t1: 44, s1: 8, y1: 1408, t2: 36, s2: 5, y2: 1458, t3: 36, s3: 6, y3: 1506, stF: 25, stS: 5, stY: 1562, nF: 34, nL: 13, nY: 1638, mF: 16, mY: 1708, rS: 29, rY: 1750, dY: 1786, bY: 1848, bSc: 0.98 }
        : (showStats && !showStars) ? { t1: 48, s1: 9, y1: 1418, t2: 38, s2: 6, y2: 1472, t3: 38, s3: 7, y3: 1524, stF: 29, stS: 6, stY: 1584, nF: 40, nL: 15, nY: 1672, mF: 19, mY: 1750, rS: 0, rY: 0, dY: 1786, bY: 1848, bSc: 1.04 }
        : (!showStats && showStars) ? { t1: 52, s1: 10, y1: 1430, t2: 40, s2: 6, y2: 1488, t3: 40, s3: 7, y3: 1544, stF: 31, stS: 6, stY: 1606, nF: 0, nL: 0, nY: 0, mF: 20, mY: 1666, rS: 38, rY: 1726, dY: 1770, bY: 1842, bSc: 1.06 }
        : { t1: 58, s1: 11, y1: 1452, t2: 44, s2: 7, y2: 1516, t3: 44, s3: 8, y3: 1578, stF: 35, stS: 7, stY: 1644, nF: 0, nL: 0, nY: 0, mF: 22, mY: 1708, rS: 0, rY: 0, dY: 1758, bY: 1836, bSc: 1.1 };
      drawSpacedGeometricText(c, spec.titleLines[0], W / 2, ly.y1, `900 ${ly.t1}px "Orbitron", "Chakra Petch", sans-serif`, ly.s1, '#FFFFFF', 'rgba(0,0,0,0.92)');
      drawSpacedGeometricText(c, spec.titleLines[1], W / 2, ly.y2, `800 ${ly.t2}px "Orbitron", "Chakra Petch", sans-serif`, ly.s2, '#FFFFFF', 'rgba(0,0,0,0.92)');
      drawSpacedGeometricText(c, spec.titleLines[2], W / 2, ly.y3, `800 ${ly.t3}px "Orbitron", "Chakra Petch", sans-serif`, ly.s3, '#FFFFFF', 'rgba(0,0,0,0.92)');
    } else {
      const baseSz = spec.id === 'jogos-vorazes' ? 70 : (spec.id === 'jogos-vorazes-em-chamas' ? 58 : 56);
      const baseSp = spec.id === 'jogos-vorazes' ? 16 : (spec.id === 'jogos-vorazes-em-chamas' ? 11 : 10);
      const bump = (showStats && showStars) ? 0 : (showStats ? 5 : (!showStats && showStars ? 8 : 14));
      ly = (showStats && showStars) ? { tF: baseSz, tS: baseSp, y1: 1442, y2: 1516, stF: 26, stS: 5, stY: 1568, nF: 34, nL: 13, nY: 1642, mF: 16, mY: 1710, rS: 29, rY: 1752, dY: 1786, bY: 1848, bSc: 0.98 }
        : (showStats && !showStars) ? { tF: baseSz + bump, tS: baseSp + 1, y1: 1452, y2: 1532, stF: 30, stS: 6, stY: 1588, nF: 40, nL: 15, nY: 1674, mF: 19, mY: 1750, rS: 0, rY: 0, dY: 1786, bY: 1848, bSc: 1.04 }
        : (!showStats && showStars) ? { tF: baseSz + bump, tS: baseSp + 2, y1: 1464, y2: 1548, stF: 32, stS: 6, stY: 1606, nF: 0, nL: 0, nY: 0, mF: 20, mY: 1664, rS: 38, rY: 1724, dY: 1770, bY: 1842, bSc: 1.06 }
        : { tF: baseSz + bump, tS: baseSp + 3, y1: 1488, y2: 1578, stF: 36, stS: 7, stY: 1644, nF: 0, nL: 0, nY: 0, mF: 22, mY: 1706, rS: 0, rY: 0, dY: 1758, bY: 1836, bSc: 1.1 };
      const tf = `900 ${ly.tF}px "Orbitron", "Chakra Petch", sans-serif`;
      drawSpacedGeometricText(c, spec.titleLines[0], W / 2, ly.y1, tf, ly.tS, '#FFFFFF', 'rgba(0,0,0,0.92)');
      drawSpacedGeometricText(c, spec.titleLines[1], W / 2, ly.y2, tf, ly.tS, '#FFFFFF', 'rgba(0,0,0,0.92)');
    }

    drawSpacedGeometricText(c, rm.statusBanner, W / 2, ly.stY, `700 ${ly.stF}px "Chakra Petch", sans-serif`, ly.stS, '#FACC15', 'rgba(0,0,0,0.85)');
    if (rm.isReading) drawCanvasProgressBar(c, 250, ly.stY + 14, W - 500, 12, rm.pct, 'rgba(255, 255, 255, 0.18)', '#FACC15');

    c.save(); c.textAlign = 'center'; c.textBaseline = 'alphabetic';
    if (showStats) {
      const cols = getSpecialStatsCols(b, spec), colW = 290, startX = W / 2 - colW, nBaseY = rm.isReading ? (ly.nY + 8) : ly.nY;
      cols.forEach((col, i) => {
        const cx = startX + i * colW;
        c.fillStyle = '#FFFFFF'; fitText(c, col.val, cx, nBaseY, 260, ly.nF, '"Chakra Petch", sans-serif', '800');
        c.fillStyle = '#FACC15'; c.font = `800 ${ly.nL}px "JetBrains Mono", monospace`; drawCleanText(c, col.lbl, cx, nBaseY + Math.round(ly.nF * 0.64));
        if (i < 2) { c.strokeStyle = 'rgba(255, 248, 245, 0.24)'; c.lineWidth = 2; c.beginPath(); c.moveTo(cx + colW / 2, nBaseY - Math.round(ly.nF * 0.80)); c.lineTo(cx + colW / 2, nBaseY + Math.round(ly.nF * 0.68)); c.stroke(); }
      });
    }
    c.fillStyle = '#FDE68A'; c.font = `800 ${ly.mF}px "JetBrains Mono", monospace`;
    drawCleanText(c, `${(b.genreResolved || spec.genre).toUpperCase()} • ${rm.isReading ? `${rm.pct}% LIDO` : formatSpecialDateTag(b)}`, W / 2, ly.mY);
    if (showStars) drawStarRow(c, b.rating, W / 2, ly.rY, ly.rS, '#FACC15', 'rgba(255, 255, 255, 0.22)', 'center');
    c.strokeStyle = 'rgba(255, 248, 245, 0.22)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(220, ly.dY); c.lineTo(W - 220, ly.dY); c.stroke();
    drawSpecialBrand(c, W / 2, ly.bY, ly.bSc, { boxBg: '#180606', boxBorder: 'rgba(250, 204, 21, 0.5)', pagesCol: '#FFF7F5', bmCol: '#FACC15', retroCol: '#FFF7F5', bookCol: '#FACC15' }, s.readerName);
    c.restore();
  }

  function drawSpecialJogosVorazesAmanhecer(c, s, spec, showStats, showStars) {
    const b = s.singleBook || {}, rm = getSingleReadingMetrics(b), art = getSpecialArtImgSync(spec, false);
    drawSpecialCoverFit(c, art, '#DFE3E0', true);
    drawSpacedMetallicText(c, (b.author || spec.author).toUpperCase(), W / 2, 92, '800 42px "Orbitron", "Chakra Petch", sans-serif', 9, '#272D29', 'rgba(184, 146, 74, 0.75)', 1.8);

    const fade = c.createLinearGradient(0, 1340, 0, 1480);
    fade.addColorStop(0, 'rgba(232, 236, 233, 0)'); fade.addColorStop(1, 'rgba(232, 236, 233, 0.94)');
    c.fillStyle = fade; c.fillRect(0, 1340, W, 140); c.fillStyle = 'rgba(232, 236, 233, 0.94)'; c.fillRect(0, 1480, W, H - 1480);

    const ly = (showStats && showStars) ? { t1: 54, y1: 1442, t2: 37, s2: 6.5, y2: 1506, stF: 25, stS: 5, stY: 1564, nF: 34, nL: 13, nY: 1640, mF: 16, mY: 1708, rS: 29, rY: 1750, dY: 1786, bY: 1848, bSc: 0.98 }
      : (showStats && !showStars) ? { t1: 58, y1: 1452, t2: 40, s2: 7, y2: 1522, stF: 29, stS: 6, stY: 1586, nF: 40, nL: 15, nY: 1674, mF: 19, mY: 1750, rS: 0, rY: 0, dY: 1786, bY: 1848, bSc: 1.04 }
      : (!showStats && showStars) ? { t1: 62, y1: 1464, t2: 43, s2: 7.5, y2: 1540, stF: 31, stS: 6, stY: 1604, nF: 0, nL: 0, nY: 0, mF: 20, mY: 1664, rS: 38, rY: 1724, dY: 1770, bY: 1842, bSc: 1.06 }
      : { t1: 68, y1: 1488, t2: 47, s2: 8, y2: 1570, stF: 35, stS: 7, stY: 1642, nF: 0, nL: 0, nY: 0, mF: 22, mY: 1706, rS: 0, rY: 0, dY: 1758, bY: 1836, bSc: 1.1 };

    const f1 = `900 ${ly.t1}px "Orbitron", "Chakra Petch", sans-serif`, f2 = `800 ${ly.t2}px "Orbitron", "Chakra Petch", sans-serif`;
    const subW = measureSpacedWidth(c, spec.titleLines[1], f2, ly.s2), matchedS1 = getMatchedSpacing(c, spec.titleLines[0], f1, subW);
    drawSpacedMetallicText(c, spec.titleLines[0], W / 2, ly.y1, f1, matchedS1, '#2A302C', '#B8924A', 2.6);
    drawSpacedMetallicText(c, spec.titleLines[1], W / 2, ly.y2, f2, ly.s2, '#323934', '#B8924A', 2.0);
    drawSpacedMetallicText(c, rm.statusBanner, W / 2, ly.stY, `700 ${ly.stF}px "Chakra Petch", sans-serif`, ly.stS, '#8C6623', null, 0);
    if (rm.isReading) drawCanvasProgressBar(c, 250, ly.stY + 14, W - 500, 12, rm.pct, 'rgba(35, 43, 38, 0.16)', '#8C6623');

    c.save(); c.textAlign = 'center'; c.textBaseline = 'alphabetic';
    if (showStats) {
      const cols = getSpecialStatsCols(b, spec), colW = 290, startX = W / 2 - colW, nBaseY = rm.isReading ? (ly.nY + 8) : ly.nY;
      cols.forEach((col, i) => {
        const cx = startX + i * colW;
        c.fillStyle = '#232B26'; fitText(c, col.val, cx, nBaseY, 260, ly.nF, '"Chakra Petch", sans-serif', '800');
        c.fillStyle = '#8C6623'; c.font = `800 ${ly.nL}px "JetBrains Mono", monospace`; drawCleanText(c, col.lbl, cx, nBaseY + Math.round(ly.nF * 0.64));
        if (i < 2) { c.strokeStyle = 'rgba(140, 102, 35, 0.35)'; c.lineWidth = 2; c.beginPath(); c.moveTo(cx + colW / 2, nBaseY - Math.round(ly.nF * 0.80)); c.lineTo(cx + colW / 2, nBaseY + Math.round(ly.nF * 0.68)); c.stroke(); }
      });
    }
    c.fillStyle = '#3B4840'; c.font = `800 ${ly.mF}px "JetBrains Mono", monospace`;
    drawCleanText(c, `${(b.genreResolved || spec.genre).toUpperCase()} • ${rm.isReading ? `${rm.pct}% LIDO` : formatSpecialDateTag(b)}`, W / 2, ly.mY);
    if (showStars) drawStarRow(c, b.rating, W / 2, ly.rY, ly.rS, '#9E762F', 'rgba(35, 43, 38, 0.2)', 'center');
    c.strokeStyle = 'rgba(140, 102, 35, 0.35)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(220, ly.dY); c.lineTo(W - 220, ly.dY); c.stroke();
    drawSpecialBrand(c, W / 2, ly.bY, ly.bSc, { boxBg: '#232B26', boxBorder: '#9E762F', pagesCol: '#F4F5F3', bmCol: '#B8924A', retroCol: '#232B26', bookCol: '#8C6623' }, s.readerName);
    c.restore();
  }

  function renderSpecialBookTemplate(c, s, spec, showStats, showStars) {
    if (spec.renderer === 'principe-cruel') drawSpecialPrincipeCruel(c, s, spec, showStats, showStars);
    else if (spec.renderer === 'rei-perverso') drawSpecialReiPerverso(c, s, spec, showStats, showStars);
    else if (spec.renderer === 'dorian-gray') drawSpecialDorianGray(c, s, spec, showStats, showStars);
    else if (spec.renderer === 'metamorfose') drawSpecialMetamorfose(c, s, spec, showStats, showStars);
    else if (spec.renderer === 'jogos-vorazes-amanhecer') drawSpecialJogosVorazesAmanhecer(c, s, spec, showStats, showStars);
    else drawSpecialJogosVorazesDark(c, s, spec, showStats, showStars);
  }

  // =========================================================================
  // RENDERIZADORES ADESIVO 3:1 (1500x500 — CONCLUÍDO & LENDO AGORA)
  // =========================================================================
  function drawRetroBookVerticalSpine(c, centerX, centerY, theme) {
    c.save(); c.translate(centerX, centerY); c.rotate(Math.PI / 2); c.textAlign = 'left';
    const retroFont = theme.retroFont || 'italic 600 32px "Fraunces", Georgia, serif';
    const bookFont = theme.bookFont || '800 32px "Plus Jakarta Sans", sans-serif';
    c.font = retroFont; const wRetro = c.measureText('Retro').width;
    c.font = bookFont; const wBook = c.measureText('Book').width;
    const iconSize = theme.iconSize || 36, gap = theme.gap || 11, totalW = iconSize + gap + wRetro + wBook;
    const startX = -totalW / 2, baseY = theme.baseY !== undefined ? theme.baseY : 11;

    const sc = iconSize / 64;
    c.save(); c.translate(startX, baseY - Math.round(iconSize * 0.75)); c.scale(sc, sc);
    const boxBg = theme.boxGrad ? (() => { const g = c.createLinearGradient(0, 0, 64, 64); g.addColorStop(0, theme.boxTop); g.addColorStop(1, theme.boxBot); return g; })() : theme.boxTop;
    roundRect(c, 0, 0, 64, 64, 16, boxBg, theme.boxBorder, 2.4);
    c.fillStyle = theme.bookFill;
    c.beginPath(); c.moveTo(16, 18); c.bezierCurveTo(22, 18, 28, 20.5, 32, 25); c.bezierCurveTo(36, 20.5, 42, 18, 48, 18);
    c.lineTo(48, 46); c.bezierCurveTo(42, 46, 36, 48, 32, 52.5); c.bezierCurveTo(28, 48, 22, 46, 16, 46); c.closePath(); c.fill();
    if (!theme.noSpineLine) {
      c.strokeStyle = theme.spineColor; c.lineWidth = 2.6; c.lineCap = 'round';
      c.beginPath(); c.moveTo(32, 25); c.lineTo(32, 52.5); c.stroke();
    }
    const bmFill = theme.bmBot ? (() => { const g = c.createLinearGradient(39, 13, 47, 29); g.addColorStop(0, theme.bmTop); g.addColorStop(1, theme.bmBot); return g; })() : theme.bmTop;
    c.fillStyle = bmFill; c.beginPath(); c.moveTo(39, 13); c.lineTo(47, 13); c.lineTo(47, 29); c.lineTo(43, 25.5); c.lineTo(39, 29); c.closePath(); c.fill();
    c.restore();

    const textX = startX + iconSize + gap;
    c.font = retroFont; c.fillStyle = theme.retroColor; drawCleanText(c, 'Retro', textX, baseY, Boolean(theme.glow), theme.glowCol);
    const bookX = textX + wRetro;
    const bookFill = theme.bookGrad2 ? (() => { const g = c.createLinearGradient(bookX, baseY - 24, bookX + wBook, baseY); g.addColorStop(0, theme.bookGrad1); g.addColorStop(1, theme.bookGrad2); return g; })() : theme.bookGrad1;
    c.font = bookFont; c.fillStyle = bookFill; drawCleanText(c, 'Book', bookX, baseY, Boolean(theme.glow), theme.glowCol);
    c.restore();
  }

  function drawStylizedAtmosphere3x1(c, sx, sy, sw, sh) {
    const baseBg = c.createLinearGradient(sx, sy, sx + sw * 0.4, sy + sh);
    baseBg.addColorStop(0, '#16122B'); baseBg.addColorStop(0.45, '#1D173A'); baseBg.addColorStop(0.8, '#131024'); baseBg.addColorStop(1, '#0B0914');
    c.fillStyle = baseBg; c.fillRect(sx, sy, sw, sh);
    c.save(); c.globalCompositeOperation = 'screen';
    const glow1 = c.createRadialGradient(sx + 240, sy + 160, 20, sx + 240, sy + 160, 460);
    glow1.addColorStop(0, 'rgba(139, 92, 246, 0.36)'); glow1.addColorStop(0.55, 'rgba(79, 70, 229, 0.15)'); glow1.addColorStop(1, 'rgba(0, 0, 0, 0)');
    c.fillStyle = glow1; c.fillRect(sx, sy, sw, sh);
    const glow2 = c.createRadialGradient(sx + sw * 0.72, sy + sh * 0.55, 30, sx + sw * 0.72, sy + sh * 0.55, 520);
    glow2.addColorStop(0, 'rgba(56, 189, 248, 0.24)'); glow2.addColorStop(0.5, 'rgba(99, 102, 241, 0.12)'); glow2.addColorStop(1, 'rgba(0, 0, 0, 0)');
    c.fillStyle = glow2; c.fillRect(sx, sy, sw, sh);
    const glow3 = c.createRadialGradient(sx + sw * 0.45, sy + sh * 0.9, 20, sx + sw * 0.45, sy + sh * 0.9, 440);
    glow3.addColorStop(0, 'rgba(192, 132, 252, 0.24)'); glow3.addColorStop(0.6, 'rgba(67, 56, 202, 0.1)'); glow3.addColorStop(1, 'rgba(0, 0, 0, 0)');
    c.fillStyle = glow3; c.fillRect(sx, sy, sw, sh);
    c.restore();
    c.save();
    c.strokeStyle = 'rgba(167, 139, 250, 0.075)'; c.lineWidth = 1.5;
    for (let x = sx + 90; x < sx + sw; x += 150) { c.beginPath(); c.moveTo(x, sy); c.lineTo(x, sy + sh); c.stroke(); }
    for (let y = sy + 90; y < sy + sh; y += 150) { c.beginPath(); c.moveTo(sx, y); c.lineTo(sx + sw, y); c.stroke(); }
    const ringCx = sx + sw * 0.52, ringCy = sy + sh * 0.5;
    c.strokeStyle = 'rgba(196, 181, 253, 0.14)'; c.lineWidth = 2; c.beginPath(); c.arc(ringCx, ringCy, 330, 0, Math.PI * 2); c.stroke();
    c.setLineDash([10, 16]); c.strokeStyle = 'rgba(125, 211, 252, 0.16)'; c.beginPath(); c.arc(ringCx, ringCy, 445, 0, Math.PI * 2); c.stroke(); c.setLineDash([]);
    [{ x: sx + 78, y: sy + 68, s: 10, col: '#DDD6FE' }, { x: sx + 430, y: sy + 54, s: 12, col: '#BAE6FD' }, { x: sx + 915, y: sy + 52, s: 10, col: '#C4B5FD' }, { x: sx + 1320, y: sy + 82, s: 12, col: '#F5D0FE' }, { x: sx + 435, y: sy + sh - 52, s: 11, col: '#BAE6FD' }, { x: sx + 1310, y: sy + sh - 56, s: 11, col: '#DDD6FE' }].forEach(sp => {
      c.fillStyle = sp.col; c.beginPath();
      c.moveTo(sp.x, sp.y - sp.s); c.quadraticCurveTo(sp.x, sp.y, sp.x + sp.s, sp.y);
      c.quadraticCurveTo(sp.x, sp.y, sp.x, sp.y + sp.s); c.quadraticCurveTo(sp.x, sp.y, sp.x - sp.s, sp.y);
      c.quadraticCurveTo(sp.x, sp.y, sp.x, sp.y - sp.s); c.fill();
    });
    c.restore();
  }
function drawTiltedHoloMiniCard(c, book, rm, cx, cy) {
    const cw = 316, ch = 396, rot = -0.058, rTL = 96, rOther = 22;
    c.save(); c.translate(cx, cy); c.rotate(rot);
    c.shadowColor = 'rgba(5, 4, 14, 0.78)'; c.shadowBlur = 36; c.shadowOffsetY = 16;
    asymmetricCardPath(c, -cw / 2, -ch / 2, cw, ch, rTL, rOther);
    c.fillStyle = '#4F46E5'; c.fill();
    c.shadowBlur = 0; c.shadowOffsetY = 0;
    c.save(); asymmetricCardPath(c, -cw / 2, -ch / 2, cw, ch, rTL, rOther); c.clip();
    const holoBase = c.createLinearGradient(-cw / 2, -ch / 2, cw * 0.42, ch * 0.52);
    holoBase.addColorStop(0.00, '#F6C68E'); holoBase.addColorStop(0.24, '#C8D8F8'); holoBase.addColorStop(0.48, '#7A79EC');
    holoBase.addColorStop(0.76, '#4338CA'); holoBase.addColorStop(1.00, '#69A8D8');
    c.fillStyle = holoBase; c.fillRect(-cw / 2, -ch / 2, cw, ch);
    const topAura = c.createRadialGradient(-cw * 0.16, -ch * 0.28, 20, -cw * 0.12, -ch * 0.24, 240);
    topAura.addColorStop(0, 'rgba(254, 215, 170, 0.72)'); topAura.addColorStop(0.55, 'rgba(221, 214, 254, 0.24)'); topAura.addColorStop(1, 'rgba(255, 255, 255, 0)');
    c.fillStyle = topAura; c.fillRect(-cw / 2, -ch / 2, cw, ch);
    const botAura = c.createRadialGradient(cw * 0.35, ch * 0.45, 20, cw * 0.35, ch * 0.45, 220);
    botAura.addColorStop(0, 'rgba(134, 239, 172, 0.32)'); botAura.addColorStop(0.6, 'rgba(56, 189, 248, 0.16)'); botAura.addColorStop(1, 'rgba(0, 0, 0, 0)');
    c.fillStyle = botAura; c.fillRect(-cw / 2, -ch / 2, cw, ch);
    [[-110, 125, 2], [-80, 155, 1.6], [30, 140, 2.1], [70, 170, 1.8], [-125, 65, 1.5], [85, 110, 2]].forEach(([dx, dy, dr]) => {
      c.fillStyle = 'rgba(255, 255, 255, 0.42)'; c.beginPath(); c.arc(dx, dy, dr, 0, Math.PI * 2); c.fill();
    });
    const spineW = 46, spineX = cw / 2 - spineW;
    const spineGrad = c.createLinearGradient(spineX, -ch / 2, cw / 2, ch / 2);
    spineGrad.addColorStop(0, 'rgba(255, 255, 255, 0.34)'); spineGrad.addColorStop(0.5, 'rgba(255, 255, 255, 0.20)'); spineGrad.addColorStop(1, 'rgba(255, 255, 255, 0.28)');
    c.fillStyle = spineGrad; c.fillRect(spineX, -ch / 2, spineW, ch);
    c.strokeStyle = 'rgba(255, 255, 255, 0.25)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(spineX, -ch / 2); c.lineTo(spineX, ch / 2); c.stroke();
    const scx = spineX + spineW / 2;
    drawMiniBookBadge(c, scx, -ch / 2 + 44, 28, '#14131D');
    c.save(); c.translate(scx, 12); c.rotate(Math.PI / 2); c.textAlign = 'center';
    c.fillStyle = '#14131D'; c.font = '800 13px "JetBrains Mono", monospace';
    drawCleanText(c, rm.isReading ? `${rm.pct}% LENDO` : '100% CONCLUÍDO', 0, 5); c.restore();
    c.save(); c.translate(scx, ch / 2 - 44); c.rotate(Math.PI / 2); c.textAlign = 'center';
    c.fillStyle = 'rgba(20, 19, 29, 0.78)'; c.font = '800 12px "JetBrains Mono", monospace';
    drawCleanText(c, `#${rm.isReading ? rm.currentPage : (book.pages || 100)}`, 0, 4); c.restore();
    drawAsymmetricBookCover(c, -cw / 2 + 22, -ch / 2 + 22, (cw - spineW) - 40, ch - 44, Math.max(46, rTL - 22), 18, book);
    const glassSheen = c.createLinearGradient(-cw / 2, -ch / 2, cw * 0.4, ch * 0.4);
    glassSheen.addColorStop(0, 'rgba(255, 255, 255, 0.14)'); glassSheen.addColorStop(0.45, 'rgba(255, 255, 255, 0.02)'); glassSheen.addColorStop(1, 'rgba(255, 255, 255, 0)');
    c.fillStyle = glassSheen; c.fillRect(-cw / 2, -ch / 2, cw, ch);
    c.restore();
    asymmetricCardPath(c, -cw / 2, -ch / 2, cw, ch, rTL, rOther);
    c.strokeStyle = 'rgba(255, 255, 255, 0.30)'; c.lineWidth = 2; c.stroke();
    c.restore();
  }
  function drawStickerCardHolo(c, s, showStats, showStars) {
    const book = s.singleBook, rm = getSingleReadingMetrics(book), stampYear = String(book.year || 2026);
    c.clearRect(0, 0, SW, SH);
    const pad = 12, sx = pad, sy = pad, sw = SW - pad * 2, sh = SH - pad * 2, rad = 42;
    c.save(); c.shadowColor = 'rgba(5, 4, 14, 0.72)'; c.shadowBlur = 22; c.shadowOffsetY = 8;
    roundRect(c, sx, sy, sw, sh, rad, '#16122B', null, 0); c.restore();
    c.save(); roundRect(c, sx, sy, sw, sh, rad); c.clip();
    drawStylizedAtmosphere3x1(c, sx, sy, sw, sh);

    const spineW = 90, spineX = sx + sw - spineW;
    c.fillStyle = 'rgba(139, 92, 246, 0.14)'; c.fillRect(spineX, sy, spineW, sh);
    c.strokeStyle = 'rgba(196, 181, 253, 0.24)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(spineX, sy); c.lineTo(spineX, sy + sh); c.stroke();
    drawRetroBookVerticalSpine(c, spineX + spineW / 2, sy + sh / 2, {
      boxGrad: true, boxTop: '#241E42', boxBot: '#141126', boxBorder: 'rgba(196, 181, 253, 0.45)',
      bookFill: '#ECE9FF', spineColor: '#141126', bmTop: '#A78BFA', bmBot: '#38BDF8',
      retroColor: '#ECE9FF', bookGrad1: '#C4B5FD', bookGrad2: '#7DD3FC'
    });
    drawTiltedHoloMiniCard(c, book, rm, sx + 224, sy + sh / 2 + 2);

    const rx = sx + 432, rightEdge = spineX - 42, rw = rightEdge - rx, ruleY = rm.isReading ? (sy + sh - 144) : (sy + sh - 122);
    const zoneTop = sy + 28, zoneBottom = (showStats || rm.isReading) ? (ruleY - 14) : (sy + sh - 28), zoneCenterY = (zoneTop + zoneBottom) / 2;
    const cfg = (showStats && showStars) ? { eyebrowSize: 15, titleSize: rm.isReading ? 40 : 44, titleLineH: rm.isReading ? 46 : 50, authorSize: 22, starSize: 27, gapEyeToTitle: rm.isReading ? 42 : 48, gapTitleToAuthor: 32, gapAuthorToStars: 40, hasBottomLine: false }
      : (showStats && !showStars) ? { eyebrowSize: 16, titleSize: rm.isReading ? 46 : 50, titleLineH: rm.isReading ? 52 : 56, authorSize: 25, starSize: 0, gapEyeToTitle: 48, gapTitleToAuthor: 38, gapAuthorToStars: 0, hasBottomLine: false }
      : (!showStats && showStars) ? { eyebrowSize: 17, titleSize: 52, titleLineH: 58, authorSize: 25, starSize: 34, gapEyeToTitle: 54, gapTitleToAuthor: 40, gapAuthorToStars: 48, hasBottomLine: true }
      : { eyebrowSize: 18, titleSize: 58, titleLineH: 64, authorSize: 28, starSize: 0, gapEyeToTitle: 60, gapTitleToAuthor: 44, gapAuthorToStars: 0, hasBottomLine: true };

    c.textAlign = 'left'; c.font = `900 ${cfg.titleSize}px "Fraunces", Georgia, serif`;
    const titleLines = getWrappedLines(c, book.title, rw, 2), titleSpan = (titleLines.length - 1) * cfg.titleLineH;
    let blockH = cfg.gapEyeToTitle + titleSpan + cfg.gapTitleToAuthor;
    if (showStars) blockH += cfg.gapAuthorToStars;
    if (cfg.hasBottomLine && !rm.isReading) blockH += 54;
    const eyebrowY = Math.max(zoneTop + 22, zoneCenterY - blockH / 2 + 10);

    c.fillStyle = '#C4B5FD'; c.font = `800 ${cfg.eyebrowSize}px "JetBrains Mono", monospace`;
    drawCleanText(c, rm.isReading ? `◷  ${rm.statusBanner}` : '✓  LEITURA CONCLUÍDA', rx, eyebrowY);

    const titleY = eyebrowY + cfg.gapEyeToTitle;
    c.save(); c.shadowColor = 'rgba(139, 92, 246, 0.42)'; c.shadowBlur = 20; c.fillStyle = '#ECE9FF';
    c.font = `900 ${cfg.titleSize}px "Fraunces", Georgia, serif`;
    titleLines.forEach((ln, idx) => c.fillText(ln, rx, titleY + idx * cfg.titleLineH)); c.restore();

    const authorY = titleY + titleSpan + cfg.gapTitleToAuthor;
    c.fillStyle = 'rgba(221, 214, 254, 0.90)'; c.font = `700 ${cfg.authorSize}px "Plus Jakarta Sans", sans-serif`;
    oneLine(c, book.author, rx, authorY, rw);

    let curY = authorY;
    if (showStars) { curY = authorY + cfg.gapAuthorToStars; drawStarRow(c, book.rating, rx, curY, cfg.starSize, '#FDE047', 'rgba(255, 255, 255, 0.24)', 'left'); }
    if (rm.isReading) {
      drawCanvasProgressBar(c, rx, ruleY - 12, rw - 92, 14, rm.pct, 'rgba(196, 181, 253, 0.22)', '#FDE047');
      c.fillStyle = '#FDE047'; c.font = '800 20px "JetBrains Mono", monospace'; c.textAlign = 'right';
      drawCleanText(c, `${rm.pct}%`, rightEdge, ruleY); c.textAlign = 'left';
    }
    if (showStats) {
      const lineTop = rm.isReading ? (ruleY + 14) : ruleY;
      c.strokeStyle = 'rgba(196, 181, 253, 0.34)'; c.lineWidth = 2; c.beginPath(); c.moveTo(rx, lineTop); c.lineTo(rightEdge, lineTop); c.stroke();
      const colW = rw / 3;
      const cols = rm.isReading ? [
        { k: 'PROGRESSO', v: rm.progressText },
        { k: rm.days > 0 ? 'LENDO HÁ' : 'INÍCIO', v: rm.days > 0 ? `${rm.days} ${rm.days === 1 ? 'dia' : 'dias'}` : (rm.startTag || 'Em curso') },
        { k: genreLabel(book).toUpperCase(), v: genreTag(book) }
      ] : [
        { k: 'PÁGINAS', v: (book.pages ? book.pages.toLocaleString('pt-BR') : '—') },
        { k: rm.days > 0 ? 'DURAÇÃO' : 'CONCLUÍDO EM', v: rm.days > 0 ? `${rm.days} ${rm.days === 1 ? 'dia' : 'dias'}` : (book.dateFormatted || stampYear) },
        { k: genreLabel(book).toUpperCase(), v: genreTag(book) }
      ];
      cols.forEach((col, i) => {
        const cx = rx + i * colW;
        c.fillStyle = '#A78BFA'; c.font = '800 15px "JetBrains Mono", monospace'; drawCleanText(c, col.k, cx, lineTop + 30);
        c.fillStyle = '#FFFFFF'; fitText(c, col.v, cx, lineTop + 72, colW - 22, 32, '"Plus Jakarta Sans", sans-serif', '900');
      });
    } else {
      const footY = rm.isReading ? (ruleY + 54) : (curY + 52);
      c.strokeStyle = 'rgba(196, 181, 253, 0.28)'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(rx, footY - 26); c.lineTo(rightEdge, footY - 26); c.stroke();
      c.fillStyle = '#DDD6FE'; c.font = '800 17px "JetBrains Mono", monospace';
      drawCleanText(c, `${rm.isReading ? `${rm.pct}% LENDO` : '100% LIDO'}  •  ${genreTag(book).toUpperCase()}`, rx, footY + 4);
    }

    const vig = c.createRadialGradient(sx + sw / 2, sy + sh / 2, 340, sx + sw / 2, sy + sh / 2, 860);
    vig.addColorStop(0, 'rgba(0, 0, 0, 0)'); vig.addColorStop(1, 'rgba(6, 5, 14, 0.52)');
    c.fillStyle = vig; c.fillRect(sx, sy, sw, sh);
    c.save(); c.globalAlpha = 0.24; c.fillStyle = c.createPattern(grainCanvas, 'repeat'); c.fillRect(sx, sy, sw, sh); c.restore();
    c.restore();
    roundRect(c, sx, sy, sw, sh, rad, null, 'rgba(196, 181, 253, 0.36)', 2.5);
  }

  function drawStickerDiarioLab(c, s, showStats, showStars) {
    const b = s.singleBook, rm = getSingleReadingMetrics(b), INK = '#161616';
    const recordCode = rm.isReading ? `PROG. ${rm.pct}%` : `NO. ${b.dateFormatted ? b.dateFormatted.replace(/\//g, '_') : (b.year || '2026')}`;
    c.clearRect(0, 0, SW, SH);
    const pad = 12, sx = pad, sy = pad, sw = SW - pad * 2, sh = SH - pad * 2, rad = 42;
    c.save(); c.shadowColor = 'rgba(0, 0, 0, 0.38)'; c.shadowBlur = 18; c.shadowOffsetY = 7;
    roundRect(c, sx, sy, sw, sh, rad, '#F28E1C', null, 0); c.restore();
    c.save(); roundRect(c, sx, sy, sw, sh, rad); c.clip();

    const wRad = c.createRadialGradient(sx + sw * 0.45, sy + sh * 0.36, 60, sx + sw * 0.5, sy + sh * 0.48, 860);
    wRad.addColorStop(0, '#FFD88A'); wRad.addColorStop(0.32, '#FBB448'); wRad.addColorStop(0.68, '#F28E1C'); wRad.addColorStop(1, '#DF740C');
    c.fillStyle = wRad; c.fillRect(sx, sy, sw, sh);
    c.save(); c.fillStyle = 'rgba(130, 55, 0, 0.065)';
    for (let y = sy + 18; y < sy + sh; y += 28) for (let x = sx + 18; x < sx + sw; x += 28) { c.beginPath(); c.arc(x, y, 2.0, 0, Math.PI * 2); c.fill(); }
    c.restore();

    const folderX = sx + 100, folderY = sy + 24, folderW = sw - 122, folderH = sh - 48;
    c.save(); c.shadowColor = 'rgba(22, 22, 22, 0.25)'; c.shadowBlur = 14; c.shadowOffsetY = 5;
    roundRect(c, folderX, folderY, folderW, folderH, 28, '#E8D9B5', INK, 4); c.restore();
    drawRetroBookVerticalSpine(c, folderX + folderW - 39, sy + sh / 2, {
      retroFont: 'italic 600 30px "Fraunces", Georgia, serif', bookFont: '800 30px "Plus Jakarta Sans", sans-serif',
      iconSize: 34, gap: 10, baseY: 9,
      boxTop: '#161616', boxBorder: INK, bookFill: '#FFFDF7', spineColor: '#161616',
      bmTop: '#98C33E', retroColor: INK, bookGrad1: '#5E8C1E'
    });

    const clipX = sx + 22, clipY = sy + 18, clipW = sw - 120, clipH = sh - 36;
    roundRect(c, clipX + 8, clipY + 8, clipW, clipH, 28, 'rgba(22, 22, 22, 0.26)', null, 0);
    roundRect(c, clipX, clipY, clipW, clipH, 28, '#98C33E', INK, 4.5);
    c.save(); c.translate(clipX + 26, sy + sh / 2); c.rotate(-Math.PI / 2);
    c.fillStyle = INK; c.font = '700 16px "Silkscreen", "JetBrains Mono", monospace'; c.textAlign = 'center';
    drawCleanText(c, 'RETROBOOK LEITURAS', 0, 5); c.restore();

    const px = clipX + 48, py = clipY + 26, pw = clipW - 70, ph = clipH - 46;
    roundRect(c, px, py, pw, ph, 16, '#FBF7EC', INK, 4);
    c.save(); roundRect(c, px + 2, py + 2, pw - 4, ph - 4, 14); c.clip();
    c.strokeStyle = 'rgba(130, 165, 195, 0.22)'; c.lineWidth = 1.5;
    for (let gx = px + 22; gx < px + pw; gx += 32) { c.beginPath(); c.moveTo(gx, py); c.lineTo(gx, py + ph); c.stroke(); }
    for (let gy = py + 22; gy < py + ph; gy += 32) { c.beginPath(); c.moveTo(px, gy); c.lineTo(px + pw, gy); c.stroke(); }
    c.restore();

    c.save(); c.translate(px + 136, clipY + 12); c.scale(0.54, 0.54);
    roundRect(c, -42, -44, 120, 64, 14, INK, INK, 4);
    c.fillStyle = '#F26457'; c.strokeStyle = INK; c.lineWidth = 4.5;
    c.beginPath(); c.moveTo(-48, -14); c.lineTo(-26, -48); c.quadraticCurveTo(0, -62, 26, -48);
    c.lineTo(48, -14); c.lineTo(106, -4); c.quadraticCurveTo(122, 0, 122, 18); c.lineTo(122, 34);
    c.quadraticCurveTo(122, 46, 108, 46); c.lineTo(-108, 46); c.quadraticCurveTo(-122, 46, -122, 34);
    c.lineTo(-122, 18); c.quadraticCurveTo(-122, 0, -106, -4); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = '#FBB448'; c.beginPath(); c.arc(0, -30, 10.5, 0, Math.PI * 2); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(-98, 22); c.lineTo(98, 22); c.stroke(); c.restore();

    c.save(); c.translate(px + 136, py + ph / 2 + 12); c.rotate(-0.048);
    const cardW = 198, cardH = 294, covW = 160, covH = 240, covX = -covW / 2, covY = -cardH / 2 + 16;
    roundRect(c, -cardW / 2 + 8, -cardH / 2 + 10, cardW, cardH, 13, 'rgba(22, 22, 22, 0.25)', null, 0);
    roundRect(c, -cardW / 2, -cardH / 2, cardW, cardH, 13, '#FFFDF7', INK, 3.8);
    c.save(); roundRect(c, covX, covY, covW, covH, 8); c.clip();
    if (b.coverImg) drawImageCover(c, b.coverImg, covX, covY, covW, covH);
    else {
      const [cTop, cBot] = b.palette || ['#2F3E75', '#172042'];
      const grad = c.createLinearGradient(covX, covY, covX + covW, covY + covH); grad.addColorStop(0, cTop); grad.addColorStop(1, cBot);
      c.fillStyle = grad; c.fillRect(covX, covY, covW, covH);
      c.fillStyle = 'rgba(255, 255, 255, 0.16)'; c.fillRect(covX, covY, 13, covH);
      c.fillStyle = 'rgba(0, 0, 0, 0.28)'; c.fillRect(covX + 13, covY, 4, covH);
      c.strokeStyle = 'rgba(255, 248, 231, 0.35)'; c.lineWidth = 1.6; c.strokeRect(covX + 20, covY + 13, covW - 30, covH - 26);
      c.textAlign = 'center'; c.fillStyle = '#FFFDF7'; c.font = '800 17px "Fraunces", Georgia, serif';
      wrapText(c, b.title, covX + covW / 2 + 4, covY + 96, covW - 36, 21, 4);
    }
    c.restore(); roundRect(c, covX, covY, covW, covH, 8, null, INK, 3);
    c.save(); c.translate(covX + 28, covY + covH - 4); c.rotate(0.08);
    c.fillStyle = '#98C33E'; c.strokeStyle = INK; c.lineWidth = 2.4;
    c.beginPath(); c.moveTo(-12, -14); c.lineTo(12, -14); c.lineTo(12, 24); c.lineTo(0, 13); c.lineTo(-12, 24); c.closePath(); c.fill(); c.stroke(); c.restore();
    c.save(); c.translate(covX + covW - 10, covY + 9); c.rotate(0.58);
    roundRect(c, -30, -9.5, 60, 19, 3.5, 'rgba(251, 180, 72, 0.92)', INK, 2);
    c.strokeStyle = 'rgba(22, 22, 22, 0.25)'; c.lineWidth = 1.5;
    for (let lx = -18; lx <= 18; lx += 9) { c.beginPath(); c.moveTo(lx, -6); c.lineTo(lx - 3, 6); c.stroke(); } c.restore();
    c.save(); c.translate(-8, -cardH / 2 - 2); c.rotate(-0.28);
    c.strokeStyle = INK; c.lineCap = 'round'; c.lineJoin = 'round'; c.lineWidth = 8.5;
    c.beginPath(); c.moveTo(-13, 30); c.lineTo(-13, -22); c.arc(0, -22, 13, Math.PI, 0, false);
    c.lineTo(13, 32); c.arc(2, 32, 11, 0, Math.PI, false); c.lineTo(-9, -12); c.stroke();
    c.strokeStyle = '#E5E7EB'; c.lineWidth = 3.8; c.stroke(); c.restore(); c.restore();

    const leftX = px + 266, rightEdge = px + pw - 32, hTop = py + 22, hBot = py + 62;
    c.strokeStyle = '#F28B82'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(leftX, hTop); c.lineTo(rightEdge, hTop); c.moveTo(leftX, hBot); c.lineTo(rightEdge, hBot); c.stroke();
    c.fillStyle = INK; c.font = '800 23px "Plus Jakarta Sans", sans-serif'; c.textAlign = 'left';
    drawCleanText(c, 'DIÁRIO DE LEITURA', leftX + 2, hBot - 10);
    c.font = '700 13px "Silkscreen", "JetBrains Mono", monospace'; c.textAlign = 'right';
    drawCleanText(c, recordCode, rightEdge - 2, hBot - 12);

    const bodyTop = hBot + 16, bodyBot = py + ph - 18, bodyCenterY = (bodyTop + bodyBot) / 2;
    if (showStats) {
      const midW = 450, blueX = leftX + midW + 22, blueW = rightEdge - blueX;
      const titleFont = showStars ? 34 : 38, titleLH = showStars ? 40 : 44;
      c.font = `800 ${titleFont}px "Fraunces", Georgia, serif`;
      const lines = getWrappedLines(c, b.title, midW - 10, 2), titleSpan = (lines.length - 1) * titleLH;
      let blockH = 34 + 34 + titleSpan + 32; if (showStars) blockH += 50;
      const startY = Math.max(bodyTop + 4, bodyCenterY - blockH / 2);

      roundRect(c, leftX, startY, 344, 34, 9, '#98C33E', INK, 2.6);
      c.fillStyle = INK; c.font = '800 13.5px "JetBrains Mono", monospace'; c.textAlign = 'center';
      drawCleanText(c, rm.isReading ? '◷ LEITURA EM ANDAMENTO' : '✓ LEITURA 100% CONCLUÍDA', leftX + 172, startY + 22);

      const titleY = startY + 76;
      c.fillStyle = INK; c.font = `800 ${titleFont}px "Fraunces", Georgia, serif`; c.textAlign = 'left';
      lines.forEach((ln, idx) => drawCleanText(c, ln, leftX, titleY + idx * titleLH));
      const authY = titleY + titleSpan + 30;
      c.fillStyle = '#334155'; c.font = `700 ${showStars ? 20 : 22}px "Plus Jakarta Sans", sans-serif`;
      oneLine(c, `por ${b.author}`, leftX, authY, midW - 16);

      if (showStars) {
        const divY = authY + 18;
        c.strokeStyle = 'rgba(22, 22, 22, 0.16)'; c.lineWidth = 2; c.beginPath(); c.moveTo(leftX, divY); c.lineTo(leftX + midW - 16, divY); c.stroke();
        drawStarRow(c, b.rating, leftX, divY + 36, 26, '#E63946', 'rgba(22, 22, 22, 0.18)', 'left');
        c.fillStyle = INK; c.font = '800 16px "JetBrains Mono", monospace';
        if (b.rating) drawCleanText(c, `${b.rating.toFixed(1)} / 5.0`, leftX + 152, divY + 34);
      }

      const boxH = 236, by = bodyCenterY - boxH / 2 + 8;
      roundRect(c, blueX + 5, by + 7, blueW, boxH, 15, 'rgba(22, 22, 22, 0.16)', null, 0);
      roundRect(c, blueX, by, blueW, boxH, 15, '#E0F2FE', INK, 3);
      c.fillStyle = '#7DD3FC'; c.fillRect(blueX + 2, by + 2, blueW - 4, 42);
      c.strokeStyle = INK; c.lineWidth = 2.8; c.beginPath(); c.moveTo(blueX, by + 44); c.lineTo(blueX + blueW, by + 44); c.stroke();
      c.fillStyle = INK; c.font = '800 14px "JetBrains Mono", monospace'; c.textAlign = 'left';
      drawCleanText(c, 'DADOS DA LEITURA', blueX + 18, by + 28);

      const cols = rm.isReading ? [
        { k: 'PROGRESSO', v: rm.progressText },
        { k: rm.days > 0 ? 'LENDO HÁ' : 'INÍCIO', v: rm.days > 0 ? `${rm.days} ${rm.days === 1 ? 'dia' : 'dias'}` : (rm.startTag || 'Em curso') },
        { k: genreLabel(b).toUpperCase(), v: genreTag(b) }
      ] : [
        { k: 'PÁGINAS', v: `${b.pages ? b.pages.toLocaleString('pt-BR') + ' págs' : '—'}` },
        rm.days > 0 ? { k: 'DURAÇÃO', v: `${rm.days} ${rm.days === 1 ? 'dia' : 'dias'}` } : { k: 'CONCLUÍDO', v: b.dateFormatted || String(b.year || '—') },
        { k: genreLabel(b).toUpperCase(), v: genreTag(b) }
      ];
      const cw3 = (blueW - 32) / 3, cyBase = rm.isReading ? (by + 84) : (by + 92);
      cols.forEach((col, i) => {
        const cx = blueX + 16 + i * cw3;
        c.fillStyle = '#475569'; c.font = '700 12.5px "JetBrains Mono", monospace'; c.textAlign = 'left'; drawCleanText(c, col.k, cx, cyBase);
        c.fillStyle = INK; c.font = '800 22px "Plus Jakarta Sans", sans-serif'; wrapText(c, col.v, cx, cyBase + 32, cw3 - 12, 26, 2);
        if (i < cols.length - 1) { c.strokeStyle = 'rgba(22, 22, 22, 0.14)'; c.lineWidth = 2; c.beginPath(); c.moveTo(cx + cw3 - 8, by + 64); c.lineTo(cx + cw3 - 8, rm.isReading ? (by + boxH - 56) : (by + boxH - 20)); c.stroke(); }
      });
      if (rm.isReading) {
        drawCanvasProgressBar(c, blueX + 16, by + boxH - 38, blueW - 102, 16, rm.pct, '#FFFDF7', '#98C33E', INK, 2.2);
        c.fillStyle = INK; c.font = '800 16px "JetBrains Mono", monospace'; c.textAlign = 'right';
        drawCleanText(c, `${rm.pct}%`, blueX + blueW - 18, by + boxH - 24);
      }
      c.save(); c.translate(blueX + 88, by); c.rotate(-0.045);
      roundRect(c, -54, -14, 108, 24, 6, '#FBB448', INK, 2.4);
      c.fillStyle = INK; c.font = '800 11.5px "JetBrains Mono", monospace'; c.textAlign = 'center';
      drawCleanText(c, rm.isReading ? `LENDO ${rm.pct}%` : 'LIVRO LIDO', 0, 2); c.restore();
    } else {
      const fullW = rightEdge - leftX, titleFont = showStars ? 42 : 48, titleLH = showStars ? 48 : 54;
      c.font = `800 ${titleFont}px "Fraunces", Georgia, serif`;
      const lines = getWrappedLines(c, b.title, fullW - 12, 2), titleSpan = (lines.length - 1) * titleLH;
      const blockH = 38 + 34 + titleSpan + 36 + (rm.isReading ? 26 : 0) + 22 + 44, startY = Math.max(bodyTop + 4, bodyCenterY - blockH / 2);

      roundRect(c, leftX, startY, 366, 38, 10, '#98C33E', INK, 2.8);
      c.fillStyle = INK; c.font = '800 14.5px "JetBrains Mono", monospace'; c.textAlign = 'center';
      drawCleanText(c, rm.isReading ? '◷ LEITURA EM ANDAMENTO' : '✓ LEITURA 100% CONCLUÍDA', leftX + 183, startY + 24);

      const titleY = startY + 84;
      c.fillStyle = INK; c.font = `800 ${titleFont}px "Fraunces", Georgia, serif`; c.textAlign = 'left';
      lines.forEach((ln, idx) => drawCleanText(c, ln, leftX, titleY + idx * titleLH));
      const authY = titleY + titleSpan + 32;
      c.fillStyle = '#334155'; c.font = `700 ${showStars ? 23 : 26}px "Plus Jakarta Sans", sans-serif`;
      oneLine(c, `por ${b.author}`, leftX, authY, fullW - 12);

      let divY = authY + 20;
      if (rm.isReading) {
        drawCanvasProgressBar(c, leftX, authY + 14, fullW - 90, 14, rm.pct, '#E0F2FE', '#98C33E', INK, 2);
        c.fillStyle = INK; c.font = '800 16px "JetBrains Mono", monospace'; c.textAlign = 'right';
        drawCleanText(c, `${rm.pct}%`, rightEdge - 8, authY + 26); c.textAlign = 'left'; divY = authY + 42;
      }
      c.strokeStyle = 'rgba(22, 22, 22, 0.18)'; c.lineWidth = 2; c.beginPath(); c.moveTo(leftX, divY); c.lineTo(rightEdge - 8, divY); c.stroke();

      const footY = divY + 18; let curX = leftX;
      if (showStars) {
        drawStarRow(c, b.rating, leftX, footY + 28, 30, '#E63946', 'rgba(22, 22, 22, 0.18)', 'left');
        c.fillStyle = INK; c.font = '800 16.5px "JetBrains Mono", monospace';
        if (b.rating) drawCleanText(c, `${b.rating.toFixed(1)} / 5.0`, leftX + 176, footY + 26); if (b.rating) curX = leftX + 288;
      }
      const gTxt = `# ${genreTag(b).toUpperCase()}`;
      c.font = '800 14.5px "JetBrains Mono", monospace';
      const gW = Math.max(176, c.measureText(gTxt).width + 34);
      roundRect(c, curX, footY, gW, 38, 19, '#FFFDF7', INK, 2.4);
      c.fillStyle = INK; c.textAlign = 'center'; drawCleanText(c, gTxt, curX + gW / 2, footY + 24);
    }

    c.save(); c.translate(px + pw - 20, py + 16); c.rotate(0.42);
    roundRect(c, -44, -12, 88, 24, 4, 'rgba(152, 195, 62, 0.92)', INK, 2.4);
    c.strokeStyle = 'rgba(22, 22, 22, 0.25)'; c.lineWidth = 1.6;
    for (let wx = -28; wx <= 28; wx += 14) { c.beginPath(); c.moveTo(wx, -8); c.lineTo(wx - 4, 8); c.stroke(); } c.restore();
    c.save(); c.translate(sx + 26, sy + sh - 78); c.rotate(-0.16);
    roundRect(c, -15, -26, 30, 52, 6, '#FFFDF7', INK, 2.4);
    c.fillStyle = '#F26457'; c.fillRect(-13, -9, 26, 9); c.strokeStyle = INK; c.lineWidth = 1.5; c.strokeRect(-13, -9, 26, 9); c.restore();
    [[px + pw - 82, py + ph - 12, 15, '#F26457'], [px + pw - 30, py + ph - 22, 12, '#7DD3FC']].forEach(([cx, cy, rOut, col]) => {
      c.save(); c.translate(cx, cy); c.fillStyle = col; c.strokeStyle = INK; c.lineWidth = 2.5; c.beginPath();
      for (let i = 0; i < 8; i++) { const r = i % 2 === 0 ? rOut : rOut * 0.34, a = (i * Math.PI) / 4; if (i === 0) c.moveTo(Math.cos(a) * r, Math.sin(a) * r); else c.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
      c.closePath(); c.fill(); c.stroke(); c.restore();
    });
    c.restore();
    roundRect(c, sx, sy, sw, sh, rad, null, INK, 4);
  }
function drawRightArchFooter3x1(c, sx, sy, sw, sh) {
    const INK = '#0D0D0D', archW = 102, leftX = sx + sw - archW, rightX = sx + sw;
    c.save(); c.fillStyle = INK;
    c.beginPath(); c.moveTo(rightX, sy); c.lineTo(leftX + 54, sy);
    c.quadraticCurveTo(leftX, sy + 24, leftX, sy + 88); c.lineTo(leftX, sy + sh - 88);
    c.quadraticCurveTo(leftX, sy + sh - 24, leftX + 54, sy + sh); c.lineTo(rightX, sy + sh);
    c.closePath(); c.fill();
    c.translate(leftX + archW / 2 + 4, sy + sh / 2); c.rotate(Math.PI / 2);
    const retroFont = 'italic 600 32px "Fraunces", Georgia, serif', bookFont = '700 32px "Plus Jakarta Sans", "Inter", sans-serif';
    c.font = retroFont; const wRetro = c.measureText('Retro').width;
    c.font = bookFont; const wBook = c.measureText('Book').width;
    const iconSize = 36, gap = 11, totalW = iconSize + gap + wRetro + wBook, startX = -totalW / 2, sc = iconSize / 64;
    c.save(); c.translate(startX, -iconSize / 2); c.scale(sc, sc);
    roundRect(c, 0, 0, 64, 64, 15, '#1D1D1B', 'rgba(244, 244, 242, 0.22)', 2.5);
    c.fillStyle = '#F4F4F2';
    c.beginPath(); c.moveTo(16, 18); c.bezierCurveTo(22, 18, 28, 20.5, 32, 25); c.bezierCurveTo(36, 20.5, 42, 18, 48, 18);
    c.lineTo(48, 46); c.bezierCurveTo(42, 46, 36, 48, 32, 52.5); c.bezierCurveTo(28, 48, 22, 46, 16, 46); c.closePath(); c.fill();
    c.strokeStyle = INK; c.lineWidth = 2.6; c.beginPath(); c.moveTo(32, 25); c.lineTo(32, 52.5); c.stroke();
    c.fillStyle = '#98C33E'; c.beginPath(); c.moveTo(39, 13); c.lineTo(47, 13); c.lineTo(47, 29); c.lineTo(43, 25.5); c.lineTo(39, 29); c.closePath(); c.fill();
    c.restore();
    const tx = startX + iconSize + gap;
    c.textAlign = 'left'; c.textBaseline = 'middle';
    c.font = retroFont; c.fillStyle = 'rgba(244, 244, 242, 0.82)'; drawCleanText(c, 'Retro', tx, 1);
    c.font = bookFont; c.fillStyle = '#F4F4F2'; drawCleanText(c, 'Book', tx + wRetro, 1);
    c.restore();
  }
  function drawStickerEditorialGrid(c, s, showStats, showStars) {
    const book = s.singleBook, rm = getSingleReadingMetrics(book), BG_GREY = '#D2D2D0', PILL_GREY = '#BEBEBC', INK = '#0D0D0D', MUTED = '#4F4F4D';
    c.clearRect(0, 0, SW, SH);
    const pad = 12, sx = pad, sy = pad, sw = SW - pad * 2, sh = SH - pad * 2, rad = 42;
    c.save(); c.shadowColor = 'rgba(0, 0, 0, 0.28)'; c.shadowBlur = 16; c.shadowOffsetY = 6;
    roundRect(c, sx, sy, sw, sh, rad, BG_GREY, null, 0); c.restore();
    c.save(); roundRect(c, sx, sy, sw, sh, rad); c.clip();
    c.fillStyle = BG_GREY; c.fillRect(sx, sy, sw, sh);
    drawRightArchFooter3x1(c, sx, sy, sw, sh);

    const innerPad = 24, gap = 14, rightAreaEnd = sx + sw - 122, boxY = sy + innerPad, boxH = sh - innerPad * 2;
    const leftBox = { x: sx + innerPad, y: boxY, w: 274, h: boxH };
    roundRect(c, leftBox.x, leftBox.y, leftBox.w, leftBox.h, 24, BG_GREY, INK, 3.2);
    const covW = 228, covH = 342;
    drawMiniBookCover2x3(c, book, leftBox.x + (leftBox.w - covW) / 2, leftBox.y + (leftBox.h - covH) / 2, covW, covH);

    const restX = leftBox.x + leftBox.w + gap, restW = rightAreaEnd - restX;
    if (showStats) {
      const specW = 424, midW = restW - specW - gap;
      const midBox = { x: restX, y: boxY, w: midW, h: boxH }, specBox = { x: restX + midW + gap, y: boxY, w: specW, h: boxH };
      [midBox, specBox].forEach(b => roundRect(c, b.x, b.y, b.w, b.h, 24, BG_GREY, INK, 3.2));

      const mx = midBox.x + 28, mw = midBox.w - 56, titleFont = showStars ? 36 : 42, titleLH = showStars ? 42 : 48;
      c.font = `700 ${titleFont}px "Plus Jakarta Sans", "Inter", sans-serif`;
      const lines = getWrappedLines(c, book.title, mw, 2), titleSpan = (lines.length - 1) * titleLH;
      let blockH = 50 + 42 + titleSpan + 34 + (rm.isReading ? 28 : 0); if (showStars) blockH += 50;
      const startY = Math.max(midBox.y + 20, (midBox.y + midBox.h / 2) - blockH / 2);

      drawPill(c, rm.isReading ? '◷ leitura em andamento' : '✓ leitura concluída', mx, startY, 46, PILL_GREY, INK, '700 20px "Inter", sans-serif', 40);
      const titleY = startY + 94;
      c.fillStyle = INK; c.font = `700 ${titleFont}px "Plus Jakarta Sans", "Inter", sans-serif`; c.textAlign = 'left';
      lines.forEach((ln, idx) => drawCleanText(c, ln, mx, titleY + idx * titleLH));
      const authY = titleY + titleSpan + 32;
      c.fillStyle = MUTED; c.font = `500 ${showStars ? 22 : 25}px "Inter", sans-serif`;
      oneLine(c, book.author, mx, authY, mw);
      if (showStars) drawStarRow(c, book.rating, mx, authY + 48, 28, INK, 'rgba(13, 13, 13, 0.2)', 'left');
      if (rm.isReading) {
        const barY = midBox.y + midBox.h - 42;
        drawCanvasProgressBar(c, mx, barY, mw - 72, 14, rm.pct, PILL_GREY, INK, INK, 2);
        c.fillStyle = INK; c.font = '700 16px "JetBrains Mono", monospace'; c.textAlign = 'right';
        drawCleanText(c, `${rm.pct}%`, mx + mw, barY + 12); c.textAlign = 'left';
      }

      const fx = specBox.x + 28, fw = specBox.w - 56;
      c.fillStyle = INK; c.font = '700 32px "Plus Jakarta Sans", "Inter", sans-serif'; c.textAlign = 'left';
      drawCleanText(c, 'Ficha da Leitura', fx, specBox.y + 66);
      drawSparkleBurstOriginalSize(c, specBox.x + specBox.w - 54, specBox.y + 68, -0.22, 0.17);
      const metrics = rm.isReading ? [
        { label: 'progresso', value: `${rm.progressText} (${rm.pct}%)` },
        { label: genreLabel(book).toLowerCase(), value: genreTag(book) },
        { label: rm.days > 0 ? 'lendo há' : 'início', value: rm.days > 0 ? `${rm.days} ${rm.days === 1 ? 'dia' : 'dias'}` : (rm.startTag || 'Em andamento') }
      ] : [
        { label: 'páginas', value: book.pages ? `${book.pages.toLocaleString('pt-BR')} págs` : '—' },
        { label: genreLabel(book).toLowerCase(), value: genreTag(book) },
        { label: rm.days > 0 ? 'duração' : 'conclusão', value: rm.days > 0 ? `${rm.days} ${rm.days === 1 ? 'dia' : 'dias'}` : (book.dateFormatted || String(book.year || 'Lido')) }
      ];
      metrics.forEach((m, idx) => {
        const my = specBox.y + 130 + idx * 96;
        c.fillStyle = MUTED; c.font = '600 16px "JetBrains Mono", monospace'; drawCleanText(c, m.label, fx, my);
        c.fillStyle = INK; fitText(c, m.value, fx, my + 34, fw, 27, '"Plus Jakarta Sans", "Inter", sans-serif', '700');
        if (idx < metrics.length - 1) { c.strokeStyle = 'rgba(13, 13, 13, 0.14)'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(fx, my + 54); c.lineTo(fx + fw, my + 54); c.stroke(); }
      });
    } else {
      const wideBox = { x: restX, y: boxY, w: restW, h: boxH };
      roundRect(c, wideBox.x, wideBox.y, wideBox.w, wideBox.h, 24, BG_GREY, INK, 3.2);
      drawSparkleBurstOriginalSize(c, wideBox.x + wideBox.w - 68, wideBox.y + 84, -0.22, 0.24);
      const wx = wideBox.x + 36, ww = wideBox.w - 150, titleFont = showStars ? 46 : 54, titleLH = showStars ? 52 : 60;
      c.font = `700 ${titleFont}px "Plus Jakarta Sans", "Inter", sans-serif`;
      const lines = getWrappedLines(c, book.title, ww, 2), titleSpan = (lines.length - 1) * titleLH;
      let blockH = 44 + 44 + titleSpan + 36 + (rm.isReading ? 32 : 0); if (showStars) blockH += 56;
      const startY = Math.max(wideBox.y + 24, (wideBox.y + wideBox.h / 2) - blockH / 2);

      const w1 = drawPill(c, rm.isReading ? '◷ leitura em andamento' : '✓ leitura concluída', wx, startY, 44, PILL_GREY, INK, '600 19px "Inter", sans-serif', 38);
      drawPill(c, genreTag(book).toLowerCase(), wx + w1 + 12, startY, 44, PILL_GREY, INK, '500 19px "Inter", sans-serif', 38);
      const titleY = startY + 100;
      c.fillStyle = INK; c.font = `700 ${titleFont}px "Plus Jakarta Sans", "Inter", sans-serif`; c.textAlign = 'left';
      lines.forEach((ln, idx) => drawCleanText(c, ln, wx, titleY + idx * titleLH));
      const authY = titleY + titleSpan + 36;
      c.fillStyle = MUTED; c.font = `500 ${showStars ? 25 : 28}px "Inter", sans-serif`;
      oneLine(c, book.author, wx, authY, ww);
      if (showStars) drawStarRow(c, book.rating, wx, authY + 54, 34, INK, 'rgba(13, 13, 13, 0.2)', 'left');
      if (rm.isReading) {
        const barY = wideBox.y + wideBox.h - 44;
        drawCanvasProgressBar(c, wx, barY, wideBox.w - 154, 15, rm.pct, PILL_GREY, INK, INK, 2);
        c.fillStyle = INK; c.font = '700 18px "JetBrains Mono", monospace'; c.textAlign = 'right';
        drawCleanText(c, `${rm.pct}%`, wideBox.x + wideBox.w - 36, barY + 13); c.textAlign = 'left';
      }
    }
    c.restore();
    roundRect(c, sx, sy, sw, sh, rad, null, INK, 3.5);
  }

  function ticketSilhouettePath3x1(c, x, y, w, h, r, notchX, notchR) {
    c.beginPath(); c.moveTo(x + r, y); c.lineTo(notchX - notchR, y); c.arc(notchX, y, notchR, Math.PI, 0, true);
    c.lineTo(x + w - r, y); c.quadraticCurveTo(x + w, y, x + w, y + r);
    c.lineTo(x + w, y + h - r); c.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    c.lineTo(notchX + notchR, y + h); c.arc(notchX, y + h, notchR, 0, Math.PI, true);
    c.lineTo(x + r, y + h); c.quadraticCurveTo(x, y + h, x, y + h - r);
    c.lineTo(x, y + r); c.quadraticCurveTo(x, y, x + r, y); c.closePath();
  }
  function drawStickerBilheteHolo(c, s, showStats, showStars) {
    const book = s.singleBook, rm = getSingleReadingMetrics(book);
    c.clearRect(0, 0, SW, SH);
    const pad = 12, sx = pad, sy = pad, sw = SW - pad * 2, sh = SH - pad * 2, rad = 38, splitX = sx + 358, notchR = 20;
    c.save(); c.shadowColor = 'rgba(0, 0, 0, 0.45)'; c.shadowBlur = 20; c.shadowOffsetY = 8;
    ticketSilhouettePath3x1(c, sx, sy, sw, sh, rad, splitX, notchR); c.fillStyle = '#DCDDE1'; c.fill(); c.restore();
    c.save(); ticketSilhouettePath3x1(c, sx, sy, sw, sh, rad, splitX, notchR); c.clip();

    const holo = c.createLinearGradient(sx, sy, splitX, sy + sh);
    holo.addColorStop(0, '#BCEFFF'); holo.addColorStop(0.5, '#E4D8FF'); holo.addColorStop(1, '#F5F7C6');
    c.fillStyle = holo; c.fillRect(sx, sy, splitX - sx, sh);
    c.fillStyle = '#DCDDE1'; c.fillRect(splitX, sy, sx + sw - splitX, sh);

    const spineW = 90, spineX = sx + sw - spineW;
    c.fillStyle = '#14161A'; c.fillRect(spineX, sy, spineW, sh);
    drawRetroBookVerticalSpine(c, spineX + spineW / 2, sy + sh / 2, {
      boxGrad: true, boxTop: '#24262E', boxBot: '#111215', boxBorder: 'rgba(188, 239, 255, 0.5)',
      bookFill: '#F8FAFC', spineColor: '#111215', bmTop: '#BCEFFF', bmBot: '#E4D8FF',
      retroColor: '#F8FAFC', bookGrad1: '#BCEFFF', bookGrad2: '#E4D8FF'
    });

    const lcx = sx + (splitX - sx) / 2;
    drawGlobeWireframe(c, lcx, sy + 68, 44, 16, '#18181B', 2.2);
    c.textAlign = 'center'; c.fillStyle = '#18181B'; c.font = '700 15px "JetBrains Mono", monospace';
    drawCleanText(c, rm.isReading ? 'LENDO AGORA' : 'TICKET LITERÁRIO', lcx, sy + 114);
    c.save(); c.strokeStyle = '#18181B'; c.lineWidth = 3.2; c.beginPath(); c.ellipse(lcx, sy + 226, 134, 52, -0.09, 0, Math.PI * 2); c.stroke();
    c.font = '800 44px "Plus Jakarta Sans", sans-serif'; drawCleanText(c, `${rm.pct}% LIDO`, lcx, sy + 242); c.restore();

    const gTxt = `+ ${genreTag(book).toUpperCase()} +`;
    c.font = '700 14px "JetBrains Mono", monospace';
    const gW = Math.min(300, Math.max(200, c.measureText(gTxt).width + 36));
    roundRect(c, lcx - gW / 2, sy + 322, gW, 36, 18, 'rgba(255, 255, 255, 0.45)', '#18181B', 2);
    c.fillStyle = '#18181B'; fitText(c, gTxt, lcx, sy + 345, gW - 24, 14, '"JetBrains Mono", monospace', '700');
    drawChecker(c, lcx - 60, sy + sh - 74, 8, 3, 15, '#18181B', 'transparent');

    c.save(); c.setLineDash([10, 8]); c.strokeStyle = '#9AA0A8'; c.lineWidth = 3;
    c.beginPath(); c.moveTo(splitX, sy + notchR + 8); c.lineTo(splitX, sy + sh - notchR - 8); c.stroke(); c.restore();

    const covX = splitX + 40, covY = sy + 42, covW = 200, covH = 300;
    drawBookCoverOrArt(c, book, covX, covY, covW, covH, '#1F1B18', '#4B475C', '#FAF9F6');
    roundRect(c, covX, covY, covW, covH, 12, null, 'rgba(20, 22, 26, 0.28)', 2);
    drawBarcode(c, covX, sy + sh - 86, covW, 46, '#14161A');

    const tx = covX + covW + 38, rightEdge = spineX - 38, tw = rightEdge - tx, ruleY = rm.isReading ? (sy + sh - 144) : (sy + sh - 122);
    const zoneTop = sy + 28, zoneBottom = (showStats || rm.isReading) ? (ruleY - 12) : (sy + sh - 28), zoneCenterY = (zoneTop + zoneBottom) / 2;
    const cfg = (showStats && showStars) ? { eyeSize: 15, titleSize: rm.isReading ? 36 : 40, titleLH: rm.isReading ? 42 : 46, authSize: 22, starSize: 28, gapEyeToTitle: 40, gapTitleToAuth: 30, gapAuthToStars: 40 }
      : (showStats && !showStars) ? { eyeSize: 16, titleSize: rm.isReading ? 42 : 46, titleLH: rm.isReading ? 48 : 52, authSize: 24, starSize: 0, gapEyeToTitle: 46, gapTitleToAuth: 34, gapAuthToStars: 0 }
      : (!showStats && showStars) ? { eyeSize: 16, titleSize: 48, titleLH: 54, authSize: 25, starSize: 34, gapEyeToTitle: 50, gapTitleToAuth: 38, gapAuthToStars: 48 }
      : { eyeSize: 17, titleSize: 54, titleLH: 60, authSize: 28, starSize: 0, gapEyeToTitle: 54, gapTitleToAuth: 42, gapAuthToStars: 0 };

    c.textAlign = 'left'; c.font = `800 ${cfg.titleSize}px "Fraunces", Georgia, serif`;
    const lines = getWrappedLines(c, book.title, tw, 2), titleSpan = (lines.length - 1) * cfg.titleLH;
    let blockH = cfg.gapEyeToTitle + titleSpan + cfg.gapTitleToAuth; if (showStars) blockH += cfg.gapAuthToStars;
    const eyeY = Math.max(zoneTop + 20, zoneCenterY - blockH / 2 + 8);

    c.fillStyle = '#555A64'; c.font = `700 ${cfg.eyeSize}px "JetBrains Mono", monospace`;
    drawCleanText(c, rm.isReading ? `◷  ${rm.statusBanner}` : '✓  LEITURA CONCLUÍDA', tx, eyeY);
    const titleY = eyeY + cfg.gapEyeToTitle;
    c.fillStyle = '#14161A'; c.font = `800 ${cfg.titleSize}px "Fraunces", Georgia, serif`;
    lines.forEach((ln, idx) => drawCleanText(c, ln, tx, titleY + idx * cfg.titleLH));
    const authY = titleY + titleSpan + cfg.gapTitleToAuth;
    c.fillStyle = '#4B5563'; c.font = `600 ${cfg.authSize}px "Plus Jakarta Sans", sans-serif`;
    oneLine(c, book.author, tx, authY, tw);
    if (showStars) drawStarRow(c, book.rating, tx, authY + cfg.gapAuthToStars, cfg.starSize, '#14161A', '#B4B8C0', 'left');
    if (rm.isReading) {
      drawCanvasProgressBar(c, tx, ruleY - 10, tw - 76, 13, rm.pct, '#B7BBC2', '#14161A');
      c.fillStyle = '#14161A'; c.font = '800 18px "JetBrains Mono", monospace'; c.textAlign = 'right';
      drawCleanText(c, `${rm.pct}%`, rightEdge, ruleY + 1); c.textAlign = 'left';
    }
    if (showStats) {
      const lineTop = rm.isReading ? (ruleY + 16) : ruleY;
      c.strokeStyle = '#B4B8C0'; c.lineWidth = 2; c.beginPath(); c.moveTo(tx, lineTop); c.lineTo(rightEdge, lineTop); c.stroke();
      c.textAlign = 'left'; c.fillStyle = '#555A64'; c.font = '700 15px "JetBrains Mono", monospace';
      if (rm.isReading) {
        drawCleanText(c, 'PROGRESSO', tx, lineTop + 30);
        drawCleanText(c, rm.days > 0 ? 'LENDO HÁ' : 'INÍCIO', tx + 270, lineTop + 30);
        c.fillStyle = '#14161A'; c.font = '800 32px "Plus Jakarta Sans", sans-serif';
        drawCleanText(c, rm.progressText, tx, lineTop + 72);
        drawCleanText(c, rm.days > 0 ? `${rm.days} ${rm.days === 1 ? 'dia' : 'dias'}` : (rm.startTag || 'Em andamento'), tx + 270, lineTop + 72);
      } else {
        drawCleanText(c, 'PÁGINAS', tx, lineTop + 32);
        drawCleanText(c, rm.days > 0 ? 'DURAÇÃO' : 'DATA DE CONCLUSÃO', tx + 240, lineTop + 32);
        c.fillStyle = '#14161A'; c.font = '800 34px "Plus Jakarta Sans", sans-serif';
        drawCleanText(c, (book.pages ? book.pages.toLocaleString('pt-BR') : '—'), tx, lineTop + 76);
        drawCleanText(c, rm.days > 0 ? `${rm.days} ${rm.days === 1 ? 'dia' : 'dias'}` : (book.dateFormatted || String(book.year || 'Concluído')), tx + 240, lineTop + 76);
      }
    }
    c.restore();
    ticketSilhouettePath3x1(c, sx, sy, sw, sh, rad, splitX, notchR);
    c.strokeStyle = '#18181B'; c.lineWidth = 3; c.stroke();
    c.save(); c.globalCompositeOperation = 'destination-out';
    [sy + 36, sy + sh - 36].forEach(hy => { c.beginPath(); c.arc(sx + 36, hy, 9, 0, Math.PI * 2); c.fill(); });
    c.restore();
    [sy + 36, sy + sh - 36].forEach(hy => { c.strokeStyle = '#18181B'; c.lineWidth = 2.5; c.beginPath(); c.arc(sx + 36, hy, 9, 0, Math.PI * 2); c.stroke(); });
  }

  function drawStickerCheckpointMint(c, s, showStats, showStars) {
    const book = s.singleBook, rm = getSingleReadingMetrics(book), MINT = '#74F7D8', BG_DARK = '#07100E';
    c.clearRect(0, 0, SW, SH);
    const pad = 12, sx = pad, sy = pad, sw = SW - pad * 2, sh = SH - pad * 2, rad = 42;
    c.save(); c.shadowColor = 'rgba(0, 0, 0, 0.55)'; c.shadowBlur = 20; c.shadowOffsetY = 8;
    roundRect(c, sx, sy, sw, sh, rad, BG_DARK, null, 0); c.restore();
    c.save(); roundRect(c, sx, sy, sw, sh, rad); c.clip();
    c.fillStyle = BG_DARK; c.fillRect(sx, sy, sw, sh);
    c.fillStyle = 'rgba(110, 247, 212, 0.065)';
    for (let y = sy + 24; y < sy + sh; y += 32) for (let x = sx + 24; x < sx + sw; x += 32) { c.beginPath(); c.arc(x, y, 2.6, 0, Math.PI * 2); c.fill(); }

    const spineW = 90, spineX = sx + sw - spineW;
    c.fillStyle = '#0C211C'; c.fillRect(spineX, sy, spineW, sh);
    c.strokeStyle = 'rgba(116, 247, 216, 0.34)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(spineX, sy); c.lineTo(spineX, sy + sh); c.stroke();
    drawRetroBookVerticalSpine(c, spineX + spineW / 2, sy + sh / 2, {
      boxGrad: true, boxTop: '#0F2E26', boxBot: BG_DARK, boxBorder: 'rgba(116, 247, 216, 0.55)',
      bookFill: '#ECFDF9', spineColor: BG_DARK, bmTop: MINT, bmBot: '#2DD4BF',
      retroColor: '#ECFDF9', bookGrad1: MINT, bookGrad2: '#34D399'
    });

    c.save(); c.translate(sx + 266, sy + sh / 2 + 12); c.rotate(0.14);
    roundRect(c, -120, -165, 240, 330, 16, MINT); roundRect(c, -104, -149, 208, 298, 10, BG_DARK);
    c.fillStyle = MINT;
    for (let py = -126; py < 126; py += 20) for (let px = -84; px < 84; px += 20) { c.beginPath(); c.arc(px + 5, py + 5, 3.8, 0, Math.PI * 2); c.fill(); }
    c.restore();

    c.save(); c.translate(sx + 178, sy + sh / 2); c.rotate(-0.08);
    c.shadowColor = 'rgba(116, 247, 216, 0.25)'; c.shadowBlur = 26; roundRect(c, -128, -184, 256, 368, 16, MINT); c.shadowBlur = 0;
    c.fillStyle = BG_DARK; c.font = '800 13px "JetBrains Mono", monospace'; c.textAlign = 'left';
    drawCleanText(c, rm.isReading ? `CHECKPOINT • ${rm.pct}%` : 'CHECKPOINT', -102, -152);
    for (let bi = 0; bi < 10; bi++) { c.fillStyle = bi < (rm.isReading ? Math.round(rm.pct / 10) : 10) ? BG_DARK : 'rgba(7, 16, 14, 0.22)'; c.fillRect(-102 + bi * 14, -140, 9, 12); }
    roundRect(c, -102, -118, 204, 246, 12, 'rgba(7, 16, 14, 0.12)', 'rgba(7, 16, 14, 0.22)', 1.8);
    c.save(); c.shadowColor = 'rgba(0, 0, 0, 0.35)'; c.shadowBlur = 12; c.shadowOffsetY = 5;
    drawBookCoverOrArt(c, book, -78, -111, 156, 232, '#0F2922', BG_DARK, MINT); c.restore();
    drawGlobeWireframe(c, -82, 154, 19, 11, BG_DARK, 1.7); drawBarcode(c, -48, 142, 96, 24, BG_DARK);
    c.fillStyle = BG_DARK; c.font = '800 15px "JetBrains Mono", monospace'; drawCleanText(c, `${rm.pct}%`, 60, 160);
    c.restore();

    const rx = sx + 432, rightEdge = spineX - 42, rw = rightEdge - rx, zoneTop = sy + 28, zoneBottom = sy + sh - 28, zoneCenterY = (zoneTop + zoneBottom) / 2;
    if (showStats) {
      const gridY = rm.isReading ? (sy + sh - 114) : (sy + sh - 116), upperCenterY = (zoneTop + (gridY - (rm.isReading ? 36 : 22))) / 2;
      const titleFont = (showStars || rm.isReading) ? 40 : 48, titleLH = (showStars || rm.isReading) ? 46 : 54;
      c.font = `800 ${titleFont}px "Plus Jakarta Sans", sans-serif`;
      const lines = getWrappedLines(c, book.title, rw, 2), titleSpan = (lines.length - 1) * titleLH;
      let blockH = 22 + 42 + titleSpan + 32; if (showStars) blockH += 44;
      const eyeY = Math.max(zoneTop + 18, upperCenterY - blockH / 2 + 10);

      c.textAlign = 'left'; c.fillStyle = MINT; c.font = '700 17px "JetBrains Mono", monospace';
      drawCleanText(c, `⚑  CHECKPOINT • ${rm.statusBanner}`, rx, eyeY);
      const titleY = eyeY + 46;
      c.fillStyle = '#FFFFFF'; c.font = `800 ${titleFont}px "Plus Jakarta Sans", sans-serif`;
      lines.forEach((ln, idx) => drawCleanText(c, ln, rx, titleY + idx * titleLH));
      const authY = titleY + titleSpan + 32;
      c.fillStyle = '#A7F3D0'; c.font = `700 ${showStars ? 22 : 25}px "Plus Jakarta Sans", sans-serif`;
      oneLine(c, `❖  ${book.author}`, rx, authY, rw);
      if (showStars) drawStarRow(c, book.rating, rx, authY + 44, 28, MINT, 'rgba(116, 247, 216, 0.2)', 'left');
      if (rm.isReading) {
        drawCanvasProgressBar(c, rx, gridY - 38, rw - 76, 13, rm.pct, 'rgba(116, 247, 216, 0.18)', MINT);
        c.fillStyle = MINT; c.font = '800 17px "JetBrains Mono", monospace'; c.textAlign = 'right';
        drawCleanText(c, `${rm.pct}%`, rightEdge, gridY - 26); c.textAlign = 'left';
      }
      c.strokeStyle = 'rgba(116, 247, 216, 0.22)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(rx, gridY - 12); c.lineTo(rightEdge, gridY - 12); c.stroke();
      const gridItems = rm.isReading ? [
        { ico: '◈', k: 'PROGRESSO', v: rm.progressText },
        { ico: '★', k: rm.days > 0 ? 'LENDO HÁ' : 'INÍCIO', v: rm.days > 0 ? `${rm.days} ${rm.days === 1 ? 'dia' : 'dias'}` : (rm.startTag || 'Em andamento') },
        { ico: '✦', k: genreLabel(book).toUpperCase(), v: genreTag(book) }
      ] : [
        { ico: '◈', k: 'PÁGINAS', v: book.pages ? `${book.pages.toLocaleString('pt-BR')} págs` : '—' },
        { ico: '★', k: rm.days > 0 ? 'DURAÇÃO' : 'CONCLUÍDO EM', v: rm.days > 0 ? `${rm.days} ${rm.days === 1 ? 'dia' : 'dias'}` : (book.dateFormatted || String(book.year || 'Lido')) },
        { ico: '✦', k: genreLabel(book).toUpperCase(), v: genreTag(book) }
      ];
      const colW = rw / 3;
      gridItems.forEach((it, idx) => {
        const gx = rx + idx * colW;
        c.fillStyle = MINT; c.font = '700 15px "JetBrains Mono", monospace'; drawCleanText(c, `${it.ico}  ${it.k}`, gx, gridY + 18);
        c.fillStyle = '#FFFFFF'; fitText(c, it.v, gx, gridY + 62, colW - 22, 32, '"Plus Jakarta Sans", sans-serif', '700');
      });
    } else {
      const titleFont = showStars ? 50 : 56, titleLH = showStars ? 56 : 62;
      c.font = `800 ${titleFont}px "Plus Jakarta Sans", sans-serif`;
      const lines = getWrappedLines(c, book.title, rw, 2), titleSpan = (lines.length - 1) * titleLH;
      let blockH = 24 + 52 + titleSpan + 38 + 52 + (rm.isReading ? 28 : 0); if (showStars) blockH += 54;
      const eyeY = Math.max(zoneTop + 22, zoneCenterY - blockH / 2 + 12);
      c.textAlign = 'left'; c.fillStyle = MINT; c.font = '700 19px "JetBrains Mono", monospace';
      drawCleanText(c, `⚑  CHECKPOINT • ${rm.statusBanner}`, rx, eyeY);
      const titleY = eyeY + 56;
      c.fillStyle = '#FFFFFF'; c.font = `800 ${titleFont}px "Plus Jakarta Sans", sans-serif`;
      lines.forEach((ln, idx) => drawCleanText(c, ln, rx, titleY + idx * titleLH));
      const authY = titleY + titleSpan + 38;
      c.fillStyle = '#A7F3D0'; c.font = `700 ${showStars ? 26 : 28}px "Plus Jakarta Sans", sans-serif`;
      oneLine(c, `❖  ${book.author}`, rx, authY, rw);
      let curY = authY;
      if (showStars) { curY = authY + 52; drawStarRow(c, book.rating, rx, curY, 34, MINT, 'rgba(116, 247, 216, 0.2)', 'left'); }
      if (rm.isReading) {
        drawCanvasProgressBar(c, rx, curY + 22, rw - 82, 14, rm.pct, 'rgba(116, 247, 216, 0.18)', MINT);
        c.fillStyle = MINT; c.font = '800 18px "JetBrains Mono", monospace'; c.textAlign = 'right';
        drawCleanText(c, `${rm.pct}%`, rightEdge, curY + 35); c.textAlign = 'left'; curY += 32;
      }
      const footY = curY + 48;
      c.strokeStyle = 'rgba(116, 247, 216, 0.24)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(rx, footY - 24); c.lineTo(rightEdge, footY - 24); c.stroke();
      c.fillStyle = MINT; c.font = '700 18px "JetBrains Mono", monospace';
      drawCleanText(c, `✦  ${genreLabel(book).toUpperCase()}:  ${genreTag(book).toUpperCase()}`, rx, footY + 6);
    }
    c.restore();
    roundRect(c, sx, sy, sw, sh, rad, null, 'rgba(116, 247, 216, 0.45)', 3);
  }
function drawSpecialStickerLeftArtwork(c, artImg, sx, sy, sw, sh, spineX, isWhiteTheme) {
    const artW = 490;
    if (artImg && artImg.complete && artImg.naturalWidth > 0) {
      c.save(); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
      const ratio = artImg.naturalWidth / artImg.naturalHeight;
      if (ratio >= 2.2) {
        const areaW = spineX - sx, scale = Math.max(areaW / artImg.naturalWidth, sh / artImg.naturalHeight);
        const dw = artImg.naturalWidth * scale, dh = artImg.naturalHeight * scale;
        c.drawImage(artImg, sx + (areaW - dw) / 2, sy + (sh - dh) / 2, dw, dh);
        const fadeWide = c.createLinearGradient(sx + 380, sy, sx + 560, sy);
        fadeWide.addColorStop(0, isWhiteTheme ? 'rgba(255,255,255,0)' : 'rgba(9,9,11,0)');
        fadeWide.addColorStop(1, isWhiteTheme ? 'rgba(255,255,255,0.92)' : 'rgba(9,9,11,0.92)');
        c.fillStyle = fadeWide; c.fillRect(sx + 380, sy, spineX - (sx + 380), sh);
      } else {
        const scale = Math.max(artW / artImg.naturalWidth, sh / artImg.naturalHeight);
        const dw = artImg.naturalWidth * scale, dh = artImg.naturalHeight * scale;
        c.drawImage(artImg, sx + (artW - dw) / 2, sy + (sh - dh) / 2, dw, dh);
        const fade = c.createLinearGradient(sx + 350, sy, sx + 506, sy);
        fade.addColorStop(0, isWhiteTheme ? 'rgba(255,255,255,0)' : 'rgba(9,9,11,0)');
        fade.addColorStop(1, isWhiteTheme ? 'rgba(255,255,255,0.99)' : 'rgba(9,9,11,0.99)');
        c.fillStyle = fade; c.fillRect(sx + 350, sy, 156, sh);
      }
      c.restore(); return;
    }
    const g = c.createRadialGradient(sx + 220, sy + sh * 0.45, 20, sx + 220, sy + sh * 0.5, 340);
    if (isWhiteTheme) { g.addColorStop(0, '#F3E8C8'); g.addColorStop(0.55, '#FAF8F2'); g.addColorStop(1, '#FFFFFF'); }
    else { g.addColorStop(0, '#27272A'); g.addColorStop(0.55, '#141417'); g.addColorStop(1, '#09090B'); }
    c.fillStyle = g; c.fillRect(sx, sy, artW, sh);
  }
  function drawSpecialStickerDorianArtwork(c, artImg, sx, sy, sw, sh) {
    if (artImg && artImg.complete && artImg.naturalWidth > 0) {
      c.save(); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
      const ratio = artImg.naturalWidth / artImg.naturalHeight;
      if (ratio >= 2.2) {
        const scale = Math.max(sw / artImg.naturalWidth, sh / artImg.naturalHeight);
        const dw = artImg.naturalWidth * scale, dh = artImg.naturalHeight * scale;
        c.drawImage(artImg, sx + (sw - dw) / 2, sy + (sh - dh) / 2, dw, dh);
        const veilStart = sx + 340, veil = c.createLinearGradient(veilStart, sy, sx + sw, sy);
        veil.addColorStop(0.00, 'rgba(7, 7, 9, 0)'); veil.addColorStop(0.32, 'rgba(7, 7, 9, 0.22)');
        veil.addColorStop(0.65, 'rgba(7, 7, 9, 0.40)'); veil.addColorStop(1.00, 'rgba(7, 7, 9, 0.50)');
        c.fillStyle = veil; c.fillRect(veilStart, sy, (sx + sw) - veilStart, sh);
      } else {
        const artW = 500, fadeStart = sx + 200, fadeEnd = sx + 540;
        c.beginPath(); c.rect(sx, sy, fadeEnd - sx, sh); c.clip();
        const scale = Math.max(artW / artImg.naturalWidth, sh / artImg.naturalHeight);
        const dw = artImg.naturalWidth * scale, dh = artImg.naturalHeight * scale;
        c.drawImage(artImg, sx + (artW - dw) / 2, sy + (sh - dh) / 2, dw, dh);
        const fade = c.createLinearGradient(fadeStart, sy, fadeEnd, sy);
        fade.addColorStop(0.00, 'rgba(7, 7, 9, 0)'); fade.addColorStop(0.28, 'rgba(7, 7, 9, 0.16)');
        fade.addColorStop(0.56, 'rgba(7, 7, 9, 0.52)'); fade.addColorStop(0.82, 'rgba(7, 7, 9, 0.88)'); fade.addColorStop(1.00, 'rgba(7, 7, 9, 1)');
        c.fillStyle = fade; c.fillRect(fadeStart, sy, fadeEnd - fadeStart, sh);
      }
      c.restore(); return;
    }
    const g = c.createRadialGradient(sx + 220, sy + sh * 0.45, 20, sx + 220, sy + sh * 0.5, 340);
    g.addColorStop(0, '#1B1817'); g.addColorStop(0.55, '#0D0C0E'); g.addColorStop(1, '#070709');
    c.fillStyle = g; c.fillRect(sx, sy, 500, sh);
  }
  function drawSpecialStickerFullBg(c, artImg, sx, sy, sw, sh, veilRgb, veilMaxAlpha, fallbackStops) {
    if (artImg && artImg.complete && artImg.naturalWidth > 0) {
      c.save(); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
      const scale = Math.max(sw / artImg.naturalWidth, sh / artImg.naturalHeight);
      const dw = artImg.naturalWidth * scale, dh = artImg.naturalHeight * scale;
      c.drawImage(artImg, sx + (sw - dw) / 2, sy + (sh - dh) / 2, dw, dh);
      const veilStart = sx + 340, veil = c.createLinearGradient(veilStart, sy, sx + sw, sy);
      veil.addColorStop(0.00, `rgba(${veilRgb}, 0)`);
      veil.addColorStop(0.32, `rgba(${veilRgb}, ${(veilMaxAlpha * 0.44).toFixed(2)})`);
      veil.addColorStop(0.65, `rgba(${veilRgb}, ${(veilMaxAlpha * 0.82).toFixed(2)})`);
      veil.addColorStop(1.00, `rgba(${veilRgb}, ${veilMaxAlpha.toFixed(2)})`);
      c.fillStyle = veil; c.fillRect(veilStart, sy, (sx + sw) - veilStart, sh);
      c.restore(); return;
    }
    const g = c.createRadialGradient(sx + 260, sy + sh * 0.45, 20, sx + 260, sy + sh * 0.5, 520);
    g.addColorStop(0, fallbackStops[0]); g.addColorStop(0.55, fallbackStops[1]); g.addColorStop(1, fallbackStops[2]);
    c.fillStyle = g; c.fillRect(sx, sy, sw, sh);
  }
  function fitMetallicStickerText(c, text, x, y, maxW, fontSize, fontFamily, weight, fillStyle, strokeStyle, strokeWidth) {
    let sz = fontSize;
    while (sz > 16) { c.font = `${weight} ${sz}px ${fontFamily}`; if (c.measureText(text).width <= maxW) break; sz -= 1.5; }
    c.save(); c.font = `${weight} ${sz}px ${fontFamily}`;
    if (strokeStyle && strokeWidth > 0) { c.save(); c.strokeStyle = strokeStyle; c.lineWidth = strokeWidth; c.lineJoin = 'round'; c.strokeText(text, x, y); c.restore(); }
    c.shadowColor = 'rgba(255, 255, 255, 0.65)'; c.shadowBlur = 10; c.shadowOffsetY = 2; c.fillStyle = fillStyle; c.fillText(text, x, y);
    c.restore();
  }

  function drawStickerSpecialBook(c, s, spec, showStats, showStars) {
    const b = s.singleBook || {}, rm = getSingleReadingMetrics(b), art = getSpecialArtImgSync(spec, true);
    const pad = 12, sx = pad, sy = pad, sw = SW - pad * 2, sh = SH - pad * 2, rad = 42;
    const dateTag = formatSpecialDateTag(b), genreTxt = (b.genreResolved || spec.genre).toUpperCase();
    const authorTxt = (b.author || spec.author).toUpperCase(), cols = getSpecialStatsCols(b, spec);
    const statusLine = rm.isReading ? `◷  ${rm.statusBanner}` : '✓  LEITURA CONCLUÍDA';
    c.clearRect(0, 0, SW, SH);

    if (spec.renderer === 'rei-perverso') {
      const shCol = 'rgba(2, 16, 20, 0.80)';
      c.save(); c.shadowColor = 'rgba(0, 0, 0, 0.65)'; c.shadowBlur = 22; c.shadowOffsetY = 8;
      roundRect(c, sx, sy, sw, sh, rad, '#04242A', null, 0); c.restore();
      c.save(); roundRect(c, sx, sy, sw, sh, rad); c.clip();
      c.fillStyle = '#04242A'; c.fillRect(sx, sy, sw, sh);
      drawSpecialStickerFullBg(c, art, sx, sy, sw, sh, '4, 36, 42', 0.42, ['#0D5C66', '#06363E', '#04242A']);

      const spineW = 90, spineX = sx + sw - spineW;
      c.strokeStyle = 'rgba(229, 189, 78, 0.42)'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(spineX, sy); c.lineTo(spineX, sy + sh); c.stroke();
      drawRetroBookVerticalSpine(c, spineX + spineW / 2, sy + sh / 2, {
        boxTop: '#052A30', boxBorder: '#D4A838', bookFill: '#FFFFFF', spineColor: '#052A30',
        bmTop: '#5EEAD4', retroColor: '#FFFFFF', bookGrad1: '#E5BD4E', glow: true, glowCol: shCol
      });

      const rx = sx + 525, rightEdge = spineX - 42, rw = rightEdge - rx, cx = rx + rw / 2;
      const zoneTop = sy + 28, zoneBottom = sy + sh - 28, zoneCenterY = (zoneTop + zoneBottom) / 2;
      c.textAlign = 'center'; c.textBaseline = 'alphabetic';

      if (showStats) {
        const statsTopY = sy + sh - 144, upperCenterY = (zoneTop + (statsTopY - (rm.isReading ? 26 : 18))) / 2;
        const cfg = showStars ? { pillH: 40, pillF: 19, titleF: 42, statusF: 22, starS: 27, g1: 50, g2: 36, g3: 38 } : { pillH: 46, pillF: 22, titleF: 48, statusF: 25, starS: 0, g1: 56, g2: 40, g3: 0 };
        const blockH = cfg.pillH + cfg.g1 + cfg.g2 + (showStars ? cfg.g3 : 0), pillY = Math.max(zoneTop + 4, upperCenterY - blockH / 2);

        c.font = `800 ${cfg.pillF}px "Cinzel", Georgia, serif`;
        const pillW = Math.min(rw - 40, Math.round(c.measureText(authorTxt).width + 64));
        roundRect(c, cx - pillW / 2, pillY, pillW, cfg.pillH, cfg.pillH / 2, null, '#D4A838', 2.4);
        c.fillStyle = '#FFFDF5'; fitText(c, authorTxt, cx, pillY + Math.round(cfg.pillH * 0.67), pillW - 36, cfg.pillF, '"Cinzel", Georgia, serif', '800', true, shCol);

        const titleY = pillY + cfg.pillH + cfg.g1, statusY = titleY + cfg.g2;
        c.fillStyle = '#FFFFFF'; fitText(c, (b.title || spec.title).toUpperCase(), cx, titleY, rw, cfg.titleF, '"Cinzel", Georgia, serif', '900', true, shCol);
        c.fillStyle = '#5EEAD4'; c.font = `900 ${cfg.statusF}px "Cinzel", Georgia, serif`; drawCleanText(c, statusLine, cx, statusY, true, shCol);
        if (showStars) drawStarRow(c, b.rating, cx, statusY + cfg.g3, cfg.starS, '#E5BD4E', 'rgba(255, 255, 255, 0.22)', 'center', true, shCol);
        if (rm.isReading) drawCanvasProgressBar(c, rx + 70, statsTopY - 26, rw - 140, 10, rm.pct, 'rgba(94, 234, 212, 0.20)', '#E5BD4E');

        c.strokeStyle = 'rgba(229, 189, 78, 0.42)'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(rx + 28, statsTopY - 10); c.lineTo(rightEdge - 28, statsTopY - 10); c.stroke();
        const colW = (rw - 40) / 3, startX = rx + 20 + colW / 2;
        cols.forEach((col, i) => {
          const x0 = startX + i * colW;
          c.fillStyle = '#FFFFFF'; fitText(c, col.val, x0, statsTopY + 34, colW - 20, 32, '"Cinzel", Georgia, serif', '800', true, shCol);
          c.fillStyle = '#E5BD4E'; c.font = '800 13px "JetBrains Mono", monospace'; drawCleanText(c, col.lbl, x0, statsTopY + 58, true, shCol);
          if (i < 2) { c.strokeStyle = 'rgba(229, 189, 78, 0.36)'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x0 + colW / 2, statsTopY + 4); c.lineTo(x0 + colW / 2, statsTopY + 62); c.stroke(); }
        });
        c.fillStyle = '#99F6E4'; c.font = '800 14px "JetBrains Mono", monospace';
        drawCleanText(c, `${genreTxt}  •  ${rm.isReading ? `${rm.pct}% LIDO` : dateTag}`, cx, sy + sh - 22, true, shCol);
      } else {
        const cfg = showStars ? { pillH: 48, pillF: 22, titleF: 54, statusF: 28, starS: 36, g1: 64, g2: 46, g3: 52, gFoot: 54 } : { pillH: 52, pillF: 24, titleF: 60, statusF: 32, starS: 0, g1: 70, g2: 50, g3: 0, gFoot: 56 };
        const blockH = cfg.pillH + cfg.g1 + cfg.g2 + (showStars ? cfg.g3 : 0) + cfg.gFoot + (rm.isReading ? 22 : 0), pillY = Math.max(zoneTop + 8, zoneCenterY - blockH / 2);

        c.font = `800 ${cfg.pillF}px "Cinzel", Georgia, serif`;
        const pillW = Math.min(rw - 36, Math.round(c.measureText(authorTxt).width + 72));
        roundRect(c, cx - pillW / 2, pillY, pillW, cfg.pillH, cfg.pillH / 2, null, '#D4A838', 2.5);
        c.fillStyle = '#FFFDF5'; fitText(c, authorTxt, cx, pillY + Math.round(cfg.pillH * 0.67), pillW - 36, cfg.pillF, '"Cinzel", Georgia, serif', '800', true, shCol);

        const titleY = pillY + cfg.pillH + cfg.g1, statusY = titleY + cfg.g2;
        c.fillStyle = '#FFFFFF'; fitText(c, (b.title || spec.title).toUpperCase(), cx, titleY, rw, cfg.titleF, '"Cinzel", Georgia, serif', '900', true, shCol);
        c.fillStyle = '#5EEAD4'; c.font = `900 ${cfg.statusF}px "Cinzel", Georgia, serif`; drawCleanText(c, statusLine, cx, statusY, true, shCol);
        let curY = statusY; if (showStars) { curY = statusY + cfg.g3; drawStarRow(c, b.rating, cx, curY, cfg.starS, '#E5BD4E', 'rgba(255, 255, 255, 0.22)', 'center', true, shCol); }
        if (rm.isReading) { drawCanvasProgressBar(c, rx + 70, curY + 14, rw - 140, 12, rm.pct, 'rgba(94, 234, 212, 0.20)', '#E5BD4E'); curY += 26; }
        const footY = curY + cfg.gFoot;
        c.strokeStyle = 'rgba(229, 189, 78, 0.42)'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(rx + 80, footY - 28); c.lineTo(rightEdge - 80, footY - 28); c.stroke();
        c.fillStyle = '#99F6E4'; c.font = '800 17px "JetBrains Mono", monospace';
        drawCleanText(c, rm.isReading ? `${genreTxt}  •  ${rm.pct}% LIDO` : genreTxt, cx, footY + 4, true, shCol);
      }
      c.restore(); roundRect(c, sx, sy, sw, sh, rad, null, '#D4A838', 3.2);
      return;
    }

    if (spec.renderer === 'dorian-gray') {
      const shCol = 'rgba(0, 0, 0, 0.78)';
      c.save(); c.shadowColor = 'rgba(0, 0, 0, 0.72)'; c.shadowBlur = 22; c.shadowOffsetY = 8;
      roundRect(c, sx, sy, sw, sh, rad, '#070709', null, 0); c.restore();
      c.save(); roundRect(c, sx, sy, sw, sh, rad); c.clip();
      c.fillStyle = '#070709'; c.fillRect(sx, sy, sw, sh);
      drawSpecialStickerDorianArtwork(c, art, sx, sy, sw, sh);

      const spineW = 90, spineX = sx + sw - spineW;
      c.strokeStyle = 'rgba(216, 164, 127, 0.30)'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(spineX, sy); c.lineTo(spineX, sy + sh); c.stroke();
      drawRetroBookVerticalSpine(c, spineX + spineW / 2, sy + sh / 2, {
        boxTop: '#141418', boxBorder: 'rgba(216, 164, 127, 0.55)', bookFill: '#FFFFFF', spineColor: '#141418',
        bmTop: '#D8A47F', retroColor: '#F5F5F3', bookGrad1: '#D8A47F', glow: true, glowCol: shCol
      });

      const rx = sx + 525, rightEdge = spineX - 42, rw = rightEdge - rx, cx = rx + rw / 2;
      const zoneTop = sy + 28, zoneBottom = sy + sh - 28, zoneCenterY = (zoneTop + zoneBottom) / 2;
      c.textAlign = 'center'; c.textBaseline = 'alphabetic';

      if (showStats) {
        const statsTopY = sy + sh - 144, upperCenterY = (zoneTop + (statsTopY - (rm.isReading ? 26 : 18))) / 2;
        const cfg = showStars ? { pillH: 38, pillF: 18, titleF: 42, statusF: 22, starS: 27, g1: 52, g2: 36, g3: 38 } : { pillH: 44, pillF: 21, titleF: 48, statusF: 25, starS: 0, g1: 58, g2: 40, g3: 0 };
        const blockH = cfg.pillH + cfg.g1 + cfg.g2 + (showStars ? cfg.g3 : 0), pillY = Math.max(zoneTop + 4, upperCenterY - blockH / 2);

        c.font = `700 ${cfg.pillF}px "Cinzel", Georgia, serif`;
        const pillW = Math.min(rw - 40, Math.round(c.measureText(authorTxt).width + 64));
        roundRect(c, cx - pillW / 2, pillY, pillW, cfg.pillH, cfg.pillH / 2, null, 'rgba(216, 164, 127, 0.60)', 2.2);
        c.fillStyle = '#D8A47F'; fitText(c, authorTxt, cx, pillY + Math.round(cfg.pillH * 0.68), pillW - 36, cfg.pillF, '"Cinzel", Georgia, serif', '700', true, shCol);

        const titleY = pillY + cfg.pillH + cfg.g1, statusY = titleY + cfg.g2;
        c.fillStyle = '#FFFFFF'; fitText(c, b.title || spec.title, cx, titleY, rw, cfg.titleF, '"Cinzel", Georgia, serif', '800', true, shCol);
        c.fillStyle = '#D8A47F'; c.font = `900 ${cfg.statusF}px "Cinzel", Georgia, serif`; drawCleanText(c, statusLine, cx, statusY, true, shCol);
        if (showStars) drawStarRow(c, b.rating, cx, statusY + cfg.g3, cfg.starS, '#D8A47F', 'rgba(255, 255, 255, 0.18)', 'center', true, shCol);
        if (rm.isReading) drawCanvasProgressBar(c, rx + 70, statsTopY - 26, rw - 140, 10, rm.pct, 'rgba(216, 164, 127, 0.20)', '#D8A47F');

        const ruleGrad = c.createLinearGradient(rx + 28, statsTopY - 10, rightEdge - 28, statsTopY - 10);
        ruleGrad.addColorStop(0, 'rgba(216, 164, 127, 0.08)'); ruleGrad.addColorStop(0.5, 'rgba(216, 164, 127, 0.72)'); ruleGrad.addColorStop(1, 'rgba(216, 164, 127, 0.08)');
        c.strokeStyle = ruleGrad; c.lineWidth = 1.8; c.beginPath(); c.moveTo(rx + 28, statsTopY - 10); c.lineTo(rightEdge - 28, statsTopY - 10); c.stroke();

        const colW = (rw - 40) / 3, startX = rx + 20 + colW / 2;
        cols.forEach((col, i) => {
          const x0 = startX + i * colW;
          c.fillStyle = '#FFFFFF'; fitText(c, col.val, x0, statsTopY + 34, colW - 20, 32, '"Cinzel", Georgia, serif', '800', true, shCol);
          c.fillStyle = '#D8A47F'; c.font = '800 13px "JetBrains Mono", monospace'; drawCleanText(c, col.lbl, x0, statsTopY + 58, true, shCol);
          if (i < 2) { c.strokeStyle = 'rgba(216, 164, 127, 0.32)'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x0 + colW / 2, statsTopY + 4); c.lineTo(x0 + colW / 2, statsTopY + 62); c.stroke(); }
        });
        c.fillStyle = '#C7C5C0'; c.font = '800 14px "JetBrains Mono", monospace';
        drawCleanText(c, `${genreTxt}  •  ${rm.isReading ? `${rm.pct}% LIDO` : dateTag}`, cx, sy + sh - 22, true, shCol);
      } else {
        const cfg = showStars ? { pillH: 46, pillF: 21, titleF: 52, statusF: 28, starS: 36, g1: 64, g2: 46, g3: 52, gFoot: 54 } : { pillH: 50, pillF: 23, titleF: 58, statusF: 32, starS: 0, g1: 70, g2: 50, g3: 0, gFoot: 56 };
        const blockH = cfg.pillH + cfg.g1 + cfg.g2 + (showStars ? cfg.g3 : 0) + cfg.gFoot + (rm.isReading ? 22 : 0), pillY = Math.max(zoneTop + 8, zoneCenterY - blockH / 2);

        c.font = `700 ${cfg.pillF}px "Cinzel", Georgia, serif`;
        const pillW = Math.min(rw - 36, Math.round(c.measureText(authorTxt).width + 72));
        roundRect(c, cx - pillW / 2, pillY, pillW, cfg.pillH, cfg.pillH / 2, null, 'rgba(216, 164, 127, 0.60)', 2.4);
        c.fillStyle = '#D8A47F'; fitText(c, authorTxt, cx, pillY + Math.round(cfg.pillH * 0.68), pillW - 36, cfg.pillF, '"Cinzel", Georgia, serif', '700', true, shCol);

        const titleY = pillY + cfg.pillH + cfg.g1, statusY = titleY + cfg.g2;
        c.fillStyle = '#FFFFFF'; fitText(c, b.title || spec.title, cx, titleY, rw, cfg.titleF, '"Cinzel", Georgia, serif', '800', true, shCol);
        c.fillStyle = '#D8A47F'; c.font = `900 ${cfg.statusF}px "Cinzel", Georgia, serif`; drawCleanText(c, statusLine, cx, statusY, true, shCol);
        let curY = statusY; if (showStars) { curY = statusY + cfg.g3; drawStarRow(c, b.rating, cx, curY, cfg.starS, '#D8A47F', 'rgba(255, 255, 255, 0.18)', 'center', true, shCol); }
        if (rm.isReading) { drawCanvasProgressBar(c, rx + 70, curY + 14, rw - 140, 12, rm.pct, 'rgba(216, 164, 127, 0.20)', '#D8A47F'); curY += 26; }
        const footY = curY + cfg.gFoot;
        c.strokeStyle = 'rgba(216, 164, 127, 0.30)'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(rx + 80, footY - 28); c.lineTo(rightEdge - 80, footY - 28); c.stroke();
        c.fillStyle = '#C7C5C0'; c.font = '800 17px "JetBrains Mono", monospace';
        drawCleanText(c, rm.isReading ? `${genreTxt}  •  ${rm.pct}% LIDO` : genreTxt, cx, footY + 4, true, shCol);
      }
      c.restore(); roundRect(c, sx, sy, sw, sh, rad, null, 'rgba(216, 164, 127, 0.42)', 3);
      return;
    }

    if (spec.renderer === 'principe-cruel' || spec.renderer === 'metamorfose') {
      const isWhite = spec.renderer === 'principe-cruel';
      const baseBg = isWhite ? '#FFFFFF' : '#09090B', borderCol = isWhite ? '#B47B18' : 'rgba(255, 255, 255, 0.40)';
      const titleCol = isWhite ? '#141416' : '#FFFFFF', statusCol = isWhite ? '#047857' : '#D4D4D8';
      const subCol = isWhite ? '#9A6B19' : '#A1A1AA', starLit = isWhite ? '#B47B18' : '#F4F4F5';
      const starEmpty = isWhite ? 'rgba(20, 20, 22, 0.18)' : 'rgba(255, 255, 255, 0.18)', divCol = isWhite ? 'rgba(180, 123, 24, 0.45)' : 'rgba(255, 255, 255, 0.24)';

      c.save(); c.shadowColor = isWhite ? 'rgba(0,0,0,0.28)' : 'rgba(0,0,0,0.65)'; c.shadowBlur = isWhite ? 18 : 22; c.shadowOffsetY = isWhite ? 7 : 8;
      roundRect(c, sx, sy, sw, sh, rad, baseBg, null, 0); c.restore();
      c.save(); roundRect(c, sx, sy, sw, sh, rad); c.clip();
      c.fillStyle = baseBg; c.fillRect(sx, sy, sw, sh);

      const spineW = 90, spineX = sx + sw - spineW;
      drawSpecialStickerLeftArtwork(c, art, sx, sy, sw, sh, spineX, isWhite);
      c.fillStyle = isWhite ? 'rgba(180, 123, 24, 0.055)' : 'rgba(255, 255, 255, 0.035)'; c.fillRect(spineX, sy, spineW, sh);
      c.strokeStyle = divCol; c.lineWidth = 1.8; c.beginPath(); c.moveTo(spineX, sy); c.lineTo(spineX, sy + sh); c.stroke();
      drawRetroBookVerticalSpine(c, spineX + spineW / 2, sy + sh / 2, isWhite ? {
        boxTop: '#111115', boxBorder: '#B47B18', bookFill: '#FFFFFF', noSpineLine: true, bmTop: '#059669', retroColor: '#141417', bookGrad1: '#047857'
      } : {
        boxTop: '#18181B', boxBorder: 'rgba(255, 255, 255, 0.45)', bookFill: '#FFFFFF', spineColor: '#18181B', bmTop: '#E4E4E7', retroColor: '#F4F4F5', bookGrad1: '#A1A1AA'
      });

      const rx = sx + 520, rightEdge = spineX - 42, rw = rightEdge - rx, cx = rx + rw / 2;
      const zoneTop = sy + 28, zoneBottom = sy + sh - 28, zoneCenterY = (zoneTop + zoneBottom) / 2;
      c.textAlign = 'center'; c.textBaseline = 'alphabetic';

      if (showStats) {
        const statsTopY = sy + sh - 144, upperCenterY = (zoneTop + (statsTopY - (rm.isReading ? 26 : 18))) / 2;
        const cfg = showStars ? { pillH: 40, pillF: 19, titleF: 38, statusF: 21, starS: 27, g1: 46, g2: 34, g3: 36 } : { pillH: 46, pillF: 22, titleF: 44, statusF: 25, starS: 0, g1: 54, g2: 38, g3: 0 };
        const blockH = cfg.pillH + cfg.g1 + cfg.g2 + (showStars ? cfg.g3 : 0), pillY = Math.max(zoneTop + 4, upperCenterY - blockH / 2);

        c.font = `800 ${cfg.pillF}px "Cinzel", Georgia, serif`;
        const pillW = Math.min(rw - 40, Math.round(c.measureText(authorTxt).width + 64));
        c.save(); c.shadowColor = isWhite ? 'rgba(0,0,0,0.08)' : 'rgba(0,0,0,0.45)'; c.shadowBlur = 12; c.shadowOffsetY = 4;
        roundRect(c, cx - pillW / 2, pillY, pillW, cfg.pillH, cfg.pillH / 2, isWhite ? '#FFFFFF' : '#18181B', isWhite ? '#B47B18' : 'rgba(255,255,255,0.42)', 2.4); c.restore();
        c.fillStyle = isWhite ? '#141416' : '#F9FAFB'; fitText(c, authorTxt, cx, pillY + Math.round(cfg.pillH * 0.67), pillW - 36, cfg.pillF, '"Cinzel", Georgia, serif', '800');

        const titleY = pillY + cfg.pillH + cfg.g1, statusY = titleY + cfg.g2;
        c.fillStyle = titleCol; fitText(c, (b.title || spec.title).toUpperCase(), cx, titleY, rw, cfg.titleF, '"Cinzel", Georgia, serif', '900');
        c.fillStyle = statusCol; c.font = `900 ${cfg.statusF}px "Cinzel", Georgia, serif`; drawCleanText(c, statusLine, cx, statusY);
        if (showStars) drawStarRow(c, b.rating, cx, statusY + cfg.g3, cfg.starS, starLit, starEmpty, 'center');
        if (rm.isReading) drawCanvasProgressBar(c, rx + 70, statsTopY - 26, rw - 140, 10, rm.pct, isWhite ? 'rgba(180,123,24,0.18)' : 'rgba(255,255,255,0.16)', statusCol);

        c.strokeStyle = divCol; c.lineWidth = 1.6; c.beginPath(); c.moveTo(rx + 28, statsTopY - 8); c.lineTo(rightEdge - 28, statsTopY - 8); c.stroke();
        const colW = (rw - 40) / 3, startX = rx + 20 + colW / 2;
        cols.forEach((col, i) => {
          const x0 = startX + i * colW;
          c.fillStyle = titleCol; fitText(c, col.val, x0, statsTopY + 34, colW - 20, 30, '"Cinzel", Georgia, serif', '800');
          c.fillStyle = subCol; c.font = '800 13px "JetBrains Mono", monospace'; drawCleanText(c, col.lbl, x0, statsTopY + 58);
          if (i < 2) { c.strokeStyle = divCol; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x0 + colW / 2, statsTopY + 4); c.lineTo(x0 + colW / 2, statsTopY + 62); c.stroke(); }
        });
        c.fillStyle = isWhite ? '#9A6B19' : '#D4D4D8'; c.font = '800 14px "JetBrains Mono", monospace';
        drawCleanText(c, `${genreTxt}  •  ${rm.isReading ? `${rm.pct}% LIDO` : dateTag}`, cx, sy + sh - 22);
      } else {
        const cfg = showStars ? { pillH: 46, pillF: 21, titleF: 48, statusF: 26, starS: 34, g1: 58, g2: 42, g3: 48, gFoot: 50 } : { pillH: 50, pillF: 23, titleF: 54, statusF: 30, starS: 0, g1: 64, g2: 46, g3: 0, gFoot: 52 };
        const blockH = cfg.pillH + cfg.g1 + cfg.g2 + (showStars ? cfg.g3 : 0) + cfg.gFoot + (rm.isReading ? 22 : 0), pillY = Math.max(zoneTop + 8, zoneCenterY - blockH / 2);

        c.font = `800 ${cfg.pillF}px "Cinzel", Georgia, serif`;
        const pillW = Math.min(rw - 36, Math.round(c.measureText(authorTxt).width + 72));
        c.save(); c.shadowColor = isWhite ? 'rgba(0,0,0,0.08)' : 'rgba(0,0,0,0.45)'; c.shadowBlur = 12; c.shadowOffsetY = 4;
        roundRect(c, cx - pillW / 2, pillY, pillW, cfg.pillH, cfg.pillH / 2, isWhite ? '#FFFFFF' : '#18181B', isWhite ? '#B47B18' : 'rgba(255,255,255,0.42)', 2.5); c.restore();
        c.fillStyle = isWhite ? '#141416' : '#F9FAFB'; fitText(c, authorTxt, cx, pillY + Math.round(cfg.pillH * 0.67), pillW - 36, cfg.pillF, '"Cinzel", Georgia, serif', '800');

        const titleY = pillY + cfg.pillH + cfg.g1, statusY = titleY + cfg.g2;
        c.fillStyle = titleCol; fitText(c, (b.title || spec.title).toUpperCase(), cx, titleY, rw, cfg.titleF, '"Cinzel", Georgia, serif', '900');
        c.fillStyle = statusCol; c.font = `900 ${cfg.statusF}px "Cinzel", Georgia, serif`; drawCleanText(c, statusLine, cx, statusY);
        let curY = statusY; if (showStars) { curY = statusY + cfg.g3; drawStarRow(c, b.rating, cx, curY, cfg.starS, starLit, starEmpty, 'center'); }
        if (rm.isReading) { drawCanvasProgressBar(c, rx + 70, curY + 14, rw - 140, 12, rm.pct, isWhite ? 'rgba(180,123,24,0.18)' : 'rgba(255,255,255,0.16)', statusCol); curY += 26; }
        const footY = curY + cfg.gFoot;
        c.strokeStyle = divCol; c.lineWidth = 1.6; c.beginPath(); c.moveTo(rx + 80, footY - 28); c.lineTo(rightEdge - 80, footY - 28); c.stroke();
        c.fillStyle = subCol; c.font = '800 17px "JetBrains Mono", monospace';
        drawCleanText(c, rm.isReading ? `${genreTxt}  •  ${rm.pct}% LIDO` : genreTxt, cx, footY + 4);
      }
      c.restore(); roundRect(c, sx, sy, sw, sh, rad, null, borderCol, 3.2);
      return;
    }
if (spec.renderer === 'jogos-vorazes-amanhecer') {
      c.save(); c.shadowColor = 'rgba(0, 0, 0, 0.38)'; c.shadowBlur = 20; c.shadowOffsetY = 7;
      roundRect(c, sx, sy, sw, sh, rad, '#DFE3E0', null, 0); c.restore();
      c.save(); roundRect(c, sx, sy, sw, sh, rad); c.clip();
      c.fillStyle = '#DFE3E0'; c.fillRect(sx, sy, sw, sh);
      drawSpecialStickerFullBg(c, art, sx, sy, sw, sh, '232, 236, 233', 0.38, ['#F1F3F1', '#DFE3E0', '#CBD1CD']);

      const spineW = 90, spineX = sx + sw - spineW;
      c.strokeStyle = 'rgba(140, 102, 35, 0.38)'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(spineX, sy); c.lineTo(spineX, sy + sh); c.stroke();
      drawRetroBookVerticalSpine(c, spineX + spineW / 2, sy + sh / 2, {
        boxTop: '#232B26', boxBorder: '#9E762F', bookFill: '#F4F5F3', spineColor: '#232B26',
        bmTop: '#B8924A', retroColor: '#232B26', bookGrad1: '#8C6623', glow: true, glowCol: 'rgba(255,255,255,0.72)'
      });

      const rx = sx + 525, rightEdge = spineX - 42, rw = rightEdge - rx, cx = rx + rw / 2;
      const zoneTop = sy + 28, zoneBottom = sy + sh - 28, zoneCenterY = (zoneTop + zoneBottom) / 2;
      c.textAlign = 'center'; c.textBaseline = 'alphabetic';

      if (showStats) {
        const statsTopY = sy + sh - 144, upperCenterY = (zoneTop + (statsTopY - (rm.isReading ? 26 : 18))) / 2;
        const cfg = showStars ? { pillH: 36, pillF: 17, t1F: 28, t2F: 42, statusF: 20, starS: 25, g1: 42, gLine: 44, g2: 32, g3: 34 } : { pillH: 42, pillF: 18, t1F: 34, t2F: 50, statusF: 24, starS: 0, g1: 50, gLine: 52, g2: 38, g3: 0 };
        const blockH = cfg.pillH + cfg.g1 + cfg.gLine + cfg.g2 + (showStars ? cfg.g3 : 0), pillY = Math.max(zoneTop + 4, upperCenterY - blockH / 2);

        c.font = `800 ${cfg.pillF}px "Orbitron", "Chakra Petch", sans-serif`;
        const pillW = Math.min(rw - 40, Math.round(c.measureText(authorTxt).width + 64));
        roundRect(c, cx - pillW / 2, pillY, pillW, cfg.pillH, cfg.pillH / 2, null, '#B8924A', 2.2);
        fitMetallicStickerText(c, authorTxt, cx, pillY + Math.round(cfg.pillH * 0.67), pillW - 36, cfg.pillF, '"Orbitron", "Chakra Petch", sans-serif', '800', '#272D29', 'rgba(184, 146, 74, 0.65)', 1.4);

        const line1Y = pillY + cfg.pillH + cfg.g1, line2Y = line1Y + cfg.gLine, statusY = line2Y + cfg.g2;
        fitMetallicStickerText(c, spec.titleLines[0], cx, line1Y, rw, cfg.t1F, '"Orbitron", "Chakra Petch", sans-serif', '900', '#2A302C', '#B8924A', 2.0);
        fitMetallicStickerText(c, spec.titleLines[1], cx, line2Y, rw, cfg.t2F, '"Orbitron", "Chakra Petch", sans-serif', '800', '#323934', '#B8924A', 1.8);
        c.fillStyle = '#8C6623'; c.font = `700 ${cfg.statusF}px "Chakra Petch", sans-serif`; drawCleanText(c, statusLine, cx, statusY, true);
        if (showStars) drawStarRow(c, b.rating, cx, statusY + cfg.g3, cfg.starS, '#9E762F', 'rgba(35, 43, 38, 0.20)', 'center', true, 'rgba(255,255,255,0.72)');
        if (rm.isReading) drawCanvasProgressBar(c, rx + 70, statsTopY - 26, rw - 140, 10, rm.pct, 'rgba(35, 43, 38, 0.16)', '#8C6623');

        c.strokeStyle = 'rgba(140, 102, 35, 0.35)'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(rx + 28, statsTopY - 8); c.lineTo(rightEdge - 28, statsTopY - 8); c.stroke();
        const colW = (rw - 40) / 3, startX = rx + 20 + colW / 2;
        cols.forEach((col, i) => {
          const x0 = startX + i * colW;
          c.fillStyle = '#232B26'; fitText(c, col.val, x0, statsTopY + 34, colW - 20, 30, '"Chakra Petch", sans-serif', '800', true);
          c.fillStyle = '#8C6623'; c.font = '800 13px "JetBrains Mono", monospace'; drawCleanText(c, col.lbl, x0, statsTopY + 58, true);
          if (i < 2) { c.strokeStyle = 'rgba(140, 102, 35, 0.35)'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x0 + colW / 2, statsTopY + 4); c.lineTo(x0 + colW / 2, statsTopY + 62); c.stroke(); }
        });
        c.fillStyle = '#3B4840'; c.font = '800 14px "JetBrains Mono", monospace'; drawCleanText(c, `${genreTxt}  •  ${rm.isReading ? `${rm.pct}% LIDO` : dateTag}`, cx, sy + sh - 22, true);
      } else {
        const cfg = showStars ? { pillH: 44, pillF: 19, t1F: 36, t2F: 52, statusF: 25, starS: 32, g1: 54, gLine: 56, g2: 40, g3: 46, gFoot: 48 } : { pillH: 48, pillF: 20, t1F: 40, t2F: 58, statusF: 28, starS: 0, g1: 60, gLine: 62, g2: 44, g3: 0, gFoot: 52 };
        const blockH = cfg.pillH + cfg.g1 + cfg.gLine + cfg.g2 + (showStars ? cfg.g3 : 0) + cfg.gFoot + (rm.isReading ? 22 : 0), pillY = Math.max(zoneTop + 8, zoneCenterY - blockH / 2);

        c.font = `800 ${cfg.pillF}px "Orbitron", "Chakra Petch", sans-serif`;
        const pillW = Math.min(rw - 36, Math.round(c.measureText(authorTxt).width + 72));
        roundRect(c, cx - pillW / 2, pillY, pillW, cfg.pillH, cfg.pillH / 2, null, '#B8924A', 2.4);
        fitMetallicStickerText(c, authorTxt, cx, pillY + Math.round(cfg.pillH * 0.67), pillW - 36, cfg.pillF, '"Orbitron", "Chakra Petch", sans-serif', '800', '#272D29', 'rgba(184, 146, 74, 0.65)', 1.5);

        const line1Y = pillY + cfg.pillH + cfg.g1, line2Y = line1Y + cfg.gLine, statusY = line2Y + cfg.g2;
        fitMetallicStickerText(c, spec.titleLines[0], cx, line1Y, rw, cfg.t1F, '"Orbitron", "Chakra Petch", sans-serif', '900', '#2A302C', '#B8924A', 2.2);
        fitMetallicStickerText(c, spec.titleLines[1], cx, line2Y, rw, cfg.t2F, '"Orbitron", "Chakra Petch", sans-serif', '800', '#323934', '#B8924A', 2.0);
        c.fillStyle = '#8C6623'; c.font = `700 ${cfg.statusF}px "Chakra Petch", sans-serif`; drawCleanText(c, statusLine, cx, statusY, true);
        let curY = statusY; if (showStars) { curY = statusY + cfg.g3; drawStarRow(c, b.rating, cx, curY, cfg.starS, '#9E762F', 'rgba(35, 43, 38, 0.20)', 'center', true, 'rgba(255,255,255,0.72)'); }
        if (rm.isReading) { drawCanvasProgressBar(c, rx + 70, curY + 14, rw - 140, 12, rm.pct, 'rgba(35, 43, 38, 0.16)', '#8C6623'); curY += 26; }
        const footY = curY + cfg.gFoot;
        c.strokeStyle = 'rgba(140, 102, 35, 0.35)'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(rx + 80, footY - 28); c.lineTo(rightEdge - 80, footY - 28); c.stroke();
        c.fillStyle = '#3B4840'; c.font = '800 17px "JetBrains Mono", monospace'; drawCleanText(c, rm.isReading ? `${genreTxt}  •  ${rm.pct}% LIDO` : genreTxt, cx, footY + 4, true);
      }
      c.restore(); roundRect(c, sx, sy, sw, sh, rad, null, '#B8924A', 3);
      return;
    }

    const is1Line = spec.id === 'jogos-vorazes', is3Lines = spec.titleLines.length === 3;
    const baseCol = spec.id === 'jogos-vorazes-cantiga' ? '#0E0404' : (spec.id === 'jogos-vorazes-em-chamas' ? '#160402' : (spec.id === 'jogos-vorazes-a-esperanca' ? '#160404' : '#1A0505'));
    const veilRgb = spec.id === 'jogos-vorazes-cantiga' ? '14, 4, 4' : (spec.id === 'jogos-vorazes-em-chamas' ? '16, 4, 2' : (spec.id === 'jogos-vorazes' ? '18, 4, 4' : '16, 4, 4'));

    c.save(); c.shadowColor = 'rgba(0, 0, 0, 0.62)'; c.shadowBlur = 22; c.shadowOffsetY = 8;
    roundRect(c, sx, sy, sw, sh, rad, baseCol, null, 0); c.restore();
    c.save(); roundRect(c, sx, sy, sw, sh, rad); c.clip();
    c.fillStyle = baseCol; c.fillRect(sx, sy, sw, sh);
    drawSpecialStickerFullBg(c, art, sx, sy, sw, sh, veilRgb, 0.42, ['#3D0B07', '#220606', baseCol]);

    const spineW = 90, spineX = sx + sw - spineW;
    c.strokeStyle = 'rgba(255, 248, 245, 0.26)'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(spineX, sy); c.lineTo(spineX, sy + sh); c.stroke();
    drawRetroBookVerticalSpine(c, spineX + spineW / 2, sy + sh / 2, {
      boxTop: spec.id === 'jogos-vorazes-em-chamas' ? '#180604' : '#180606',
      boxBorder: 'rgba(250, 204, 21, 0.5)', bookFill: '#FFF7F5', spineColor: '#180606',
      bmTop: '#FACC15', retroColor: '#FFF7F5', bookGrad1: '#FACC15', glow: true, glowCol: 'rgba(0,0,0,0.72)'
    });

    const rx = sx + 525, rightEdge = spineX - 42, rw = rightEdge - rx, cx = rx + rw / 2;
    const zoneTop = sy + 28, zoneBottom = sy + sh - 28, zoneCenterY = (zoneTop + zoneBottom) / 2;
    c.textAlign = 'center'; c.textBaseline = 'alphabetic';
    const shCol = 'rgba(0, 0, 0, 0.72)';

    if (showStats) {
      const statsTopY = sy + sh - 144, upperCenterY = (zoneTop + (statsTopY - (rm.isReading ? 26 : 18))) / 2;
      let statusY = 0;
      if (is3Lines) {
        const cfg = showStars ? { pillH: 32, pillF: 16, t1F: 23, t2F: 34, t3F: 32, statusF: 18, starS: 23, g1: 36, gLine1: 36, gLine2: 36, g2: 30, g3: 32 } : { pillH: 38, pillF: 17, t1F: 28, t2F: 42, t3F: 40, statusF: 22, starS: 0, g1: 44, gLine1: 44, gLine2: 44, g2: 36, g3: 0 };
        const blockH = cfg.pillH + cfg.g1 + cfg.gLine1 + cfg.gLine2 + cfg.g2 + (showStars ? cfg.g3 : 0), pillY = Math.max(zoneTop + 4, upperCenterY - blockH / 2);
        c.font = `800 ${cfg.pillF}px "Orbitron", "Chakra Petch", sans-serif`;
        const pillW = Math.min(rw - 40, Math.round(c.measureText(authorTxt).width + 60));
        roundRect(c, cx - pillW / 2, pillY, pillW, cfg.pillH, cfg.pillH / 2, null, 'rgba(250, 204, 21, 0.50)', 2.2);
        c.fillStyle = '#FFFFFF'; fitText(c, authorTxt, cx, pillY + Math.round(cfg.pillH * 0.67), pillW - 32, cfg.pillF, '"Orbitron", "Chakra Petch", sans-serif', '800', true, shCol);
        const l1Y = pillY + cfg.pillH + cfg.g1, l2Y = l1Y + cfg.gLine1, l3Y = l2Y + cfg.gLine2;
        fitText(c, spec.titleLines[0], cx, l1Y, rw, cfg.t1F, '"Orbitron", "Chakra Petch", sans-serif', '800', true, shCol);
        fitText(c, spec.titleLines[1], cx, l2Y, rw, cfg.t2F, '"Orbitron", "Chakra Petch", sans-serif', '900', true, shCol);
        fitText(c, spec.titleLines[2], cx, l3Y, rw, cfg.t3F, '"Orbitron", "Chakra Petch", sans-serif', '900', true, shCol);
        statusY = l3Y + cfg.g2;
        c.fillStyle = '#FACC15'; c.font = `700 ${cfg.statusF}px "Chakra Petch", sans-serif`; drawCleanText(c, statusLine, cx, statusY, true, shCol);
        if (showStars) drawStarRow(c, b.rating, cx, statusY + cfg.g3, cfg.starS, '#FACC15', 'rgba(255, 255, 255, 0.22)', 'center', true, shCol);
      } else if (is1Line) {
        const cfg = showStars ? { pillH: 40, pillF: 18, titleF: 46, statusF: 21, starS: 26, g1: 54, g2: 36, g3: 36 } : { pillH: 46, pillF: 20, titleF: 54, statusF: 25, starS: 0, g1: 66, g2: 42, g3: 0 };
        const blockH = cfg.pillH + cfg.g1 + cfg.g2 + (showStars ? cfg.g3 : 0), pillY = Math.max(zoneTop + 4, upperCenterY - blockH / 2);
        c.font = `800 ${cfg.pillF}px "Orbitron", "Chakra Petch", sans-serif`;
        const pillW = Math.min(rw - 40, Math.round(c.measureText(authorTxt).width + 64));
        roundRect(c, cx - pillW / 2, pillY, pillW, cfg.pillH, cfg.pillH / 2, null, 'rgba(250, 204, 21, 0.50)', 2.2);
        c.fillStyle = '#FFFFFF'; fitText(c, authorTxt, cx, pillY + Math.round(cfg.pillH * 0.67), pillW - 36, cfg.pillF, '"Orbitron", "Chakra Petch", sans-serif', '800', true, shCol);
        const titleY = pillY + cfg.pillH + cfg.g1;
        fitText(c, (b.title || spec.title).toUpperCase(), cx, titleY, rw, cfg.titleF, '"Orbitron", "Chakra Petch", sans-serif', '900', true, shCol);
        statusY = titleY + cfg.g2;
        c.fillStyle = '#FACC15'; c.font = `700 ${cfg.statusF}px "Chakra Petch", sans-serif`; drawCleanText(c, statusLine, cx, statusY, true, shCol);
        if (showStars) drawStarRow(c, b.rating, cx, statusY + cfg.g3, cfg.starS, '#FACC15', 'rgba(255, 255, 255, 0.22)', 'center', true, shCol);
      } else {
        const cfg = showStars ? { pillH: 36, pillF: 17, t1F: 28, t2F: 44, statusF: 20, starS: 25, g1: 42, gLine: 44, g2: 32, g3: 34 } : { pillH: 42, pillF: 18, t1F: 34, t2F: 52, statusF: 24, starS: 0, g1: 50, gLine: 52, g2: 38, g3: 0 };
        const blockH = cfg.pillH + cfg.g1 + cfg.gLine + cfg.g2 + (showStars ? cfg.g3 : 0), pillY = Math.max(zoneTop + 4, upperCenterY - blockH / 2);
        c.font = `800 ${cfg.pillF}px "Orbitron", "Chakra Petch", sans-serif`;
        const pillW = Math.min(rw - 40, Math.round(c.measureText(authorTxt).width + 64));
        roundRect(c, cx - pillW / 2, pillY, pillW, cfg.pillH, cfg.pillH / 2, null, 'rgba(250, 204, 21, 0.50)', 2.2);
        c.fillStyle = '#FFFFFF'; fitText(c, authorTxt, cx, pillY + Math.round(cfg.pillH * 0.67), pillW - 36, cfg.pillF, '"Orbitron", "Chakra Petch", sans-serif', '800', true, shCol);
        const l1Y = pillY + cfg.pillH + cfg.g1, l2Y = l1Y + cfg.gLine;
        fitText(c, spec.titleLines[0], cx, l1Y, rw, cfg.t1F, '"Orbitron", "Chakra Petch", sans-serif', '800', true, shCol);
        fitText(c, spec.titleLines[1], cx, l2Y, rw, cfg.t2F, '"Orbitron", "Chakra Petch", sans-serif', '900', true, shCol);
        statusY = l2Y + cfg.g2;
        c.fillStyle = '#FACC15'; c.font = `700 ${cfg.statusF}px "Chakra Petch", sans-serif`; drawCleanText(c, statusLine, cx, statusY, true, shCol);
        if (showStars) drawStarRow(c, b.rating, cx, statusY + cfg.g3, cfg.starS, '#FACC15', 'rgba(255, 255, 255, 0.22)', 'center', true, shCol);
      }

      if (rm.isReading) drawCanvasProgressBar(c, rx + 70, statsTopY - 26, rw - 140, 10, rm.pct, 'rgba(255, 255, 255, 0.18)', '#FACC15');
      c.strokeStyle = 'rgba(255, 248, 245, 0.26)'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(rx + 28, statsTopY - 8); c.lineTo(rightEdge - 28, statsTopY - 8); c.stroke();
      const colW = (rw - 40) / 3, startX = rx + 20 + colW / 2;
      cols.forEach((col, i) => {
        const x0 = startX + i * colW;
        c.fillStyle = '#FFFFFF'; fitText(c, col.val, x0, statsTopY + 34, colW - 20, 30, '"Chakra Petch", sans-serif', '800', true, shCol);
        c.fillStyle = '#FACC15'; c.font = '800 13px "JetBrains Mono", monospace'; drawCleanText(c, col.lbl, x0, statsTopY + 58, true, shCol);
        if (i < 2) { c.strokeStyle = 'rgba(255, 248, 245, 0.26)'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x0 + colW / 2, statsTopY + 4); c.lineTo(x0 + colW / 2, statsTopY + 62); c.stroke(); }
      });
      c.fillStyle = '#FDE68A'; c.font = '800 14px "JetBrains Mono", monospace'; drawCleanText(c, `${genreTxt}  •  ${rm.isReading ? `${rm.pct}% LIDO` : dateTag}`, cx, sy + sh - 22, true, shCol);
    } else {
      let curY = 0, footGap = 50;
      if (is3Lines) {
        const cfg = showStars ? { pillH: 40, pillF: 18, t1F: 30, t2F: 46, t3F: 44, statusF: 24, starS: 30, g1: 48, gLine1: 48, gLine2: 48, g2: 38, g3: 44, gFoot: 46 } : { pillH: 46, pillF: 19, t1F: 36, t2F: 54, t3F: 52, statusF: 28, starS: 0, g1: 56, gLine1: 56, gLine2: 56, g2: 44, g3: 0, gFoot: 52 };
        footGap = cfg.gFoot;
        const blockH = cfg.pillH + cfg.g1 + cfg.gLine1 + cfg.gLine2 + cfg.g2 + (showStars ? cfg.g3 : 0) + cfg.gFoot + (rm.isReading ? 22 : 0), pillY = Math.max(zoneTop + 8, zoneCenterY - blockH / 2);
        c.font = `800 ${cfg.pillF}px "Orbitron", "Chakra Petch", sans-serif`;
        const pillW = Math.min(rw - 36, Math.round(c.measureText(authorTxt).width + 68));
        roundRect(c, cx - pillW / 2, pillY, pillW, cfg.pillH, cfg.pillH / 2, null, 'rgba(250, 204, 21, 0.50)', 2.4);
        c.fillStyle = '#FFFFFF'; fitText(c, authorTxt, cx, pillY + Math.round(cfg.pillH * 0.67), pillW - 36, cfg.pillF, '"Orbitron", "Chakra Petch", sans-serif', '800', true, shCol);
        const l1Y = pillY + cfg.pillH + cfg.g1, l2Y = l1Y + cfg.gLine1, l3Y = l2Y + cfg.gLine2, statusY = l3Y + cfg.g2;
        fitText(c, spec.titleLines[0], cx, l1Y, rw, cfg.t1F, '"Orbitron", "Chakra Petch", sans-serif', '800', true, shCol);
        fitText(c, spec.titleLines[1], cx, l2Y, rw, cfg.t2F, '"Orbitron", "Chakra Petch", sans-serif', '900', true, shCol);
        fitText(c, spec.titleLines[2], cx, l3Y, rw, cfg.t3F, '"Orbitron", "Chakra Petch", sans-serif', '900', true, shCol);
        c.fillStyle = '#FACC15'; c.font = `700 ${cfg.statusF}px "Chakra Petch", sans-serif`; drawCleanText(c, statusLine, cx, statusY, true, shCol);
        curY = statusY; if (showStars) { curY = statusY + cfg.g3; drawStarRow(c, b.rating, cx, curY, cfg.starS, '#FACC15', 'rgba(255, 255, 255, 0.22)', 'center', true, shCol); }
      } else if (is1Line) {
        const cfg = showStars ? { pillH: 46, pillF: 20, titleF: 56, statusF: 26, starS: 34, g1: 64, g2: 44, g3: 48, gFoot: 50 } : { pillH: 52, pillF: 22, titleF: 64, statusF: 31, starS: 0, g1: 74, g2: 50, g3: 0, gFoot: 56 };
        footGap = cfg.gFoot;
        const blockH = cfg.pillH + cfg.g1 + cfg.g2 + (showStars ? cfg.g3 : 0) + cfg.gFoot + (rm.isReading ? 22 : 0), pillY = Math.max(zoneTop + 8, zoneCenterY - blockH / 2);
        c.font = `800 ${cfg.pillF}px "Orbitron", "Chakra Petch", sans-serif`;
        const pillW = Math.min(rw - 36, Math.round(c.measureText(authorTxt).width + 72));
        roundRect(c, cx - pillW / 2, pillY, pillW, cfg.pillH, cfg.pillH / 2, null, 'rgba(250, 204, 21, 0.50)', 2.4);
        c.fillStyle = '#FFFFFF'; fitText(c, authorTxt, cx, pillY + Math.round(cfg.pillH * 0.67), pillW - 36, cfg.pillF, '"Orbitron", "Chakra Petch", sans-serif', '800', true, shCol);
        const titleY = pillY + cfg.pillH + cfg.g1, statusY = titleY + cfg.g2;
        fitText(c, (b.title || spec.title).toUpperCase(), cx, titleY, rw, cfg.titleF, '"Orbitron", "Chakra Petch", sans-serif', '900', true, shCol);
        c.fillStyle = '#FACC15'; c.font = `700 ${cfg.statusF}px "Chakra Petch", sans-serif`; drawCleanText(c, statusLine, cx, statusY, true, shCol);
        curY = statusY; if (showStars) { curY = statusY + cfg.g3; drawStarRow(c, b.rating, cx, curY, cfg.starS, '#FACC15', 'rgba(255, 255, 255, 0.22)', 'center', true, shCol); }
      } else {
        const cfg = showStars ? { pillH: 44, pillF: 19, t1F: 36, t2F: 54, statusF: 25, starS: 32, g1: 54, gLine: 56, g2: 40, g3: 46, gFoot: 48 } : { pillH: 48, pillF: 20, t1F: 42, t2F: 64, statusF: 29, starS: 0, g1: 62, gLine: 64, g2: 46, g3: 0, gFoot: 54 };
        footGap = cfg.gFoot;
        const blockH = cfg.pillH + cfg.g1 + cfg.gLine + cfg.g2 + (showStars ? cfg.g3 : 0) + cfg.gFoot + (rm.isReading ? 22 : 0), pillY = Math.max(zoneTop + 8, zoneCenterY - blockH / 2);
        c.font = `800 ${cfg.pillF}px "Orbitron", "Chakra Petch", sans-serif`;
        const pillW = Math.min(rw - 36, Math.round(c.measureText(authorTxt).width + 72));
        roundRect(c, cx - pillW / 2, pillY, pillW, cfg.pillH, cfg.pillH / 2, null, 'rgba(250, 204, 21, 0.50)', 2.4);
        c.fillStyle = '#FFFFFF'; fitText(c, authorTxt, cx, pillY + Math.round(cfg.pillH * 0.67), pillW - 36, cfg.pillF, '"Orbitron", "Chakra Petch", sans-serif', '800', true, shCol);
        const l1Y = pillY + cfg.pillH + cfg.g1, l2Y = l1Y + cfg.gLine, statusY = l2Y + cfg.g2;
        fitText(c, spec.titleLines[0], cx, l1Y, rw, cfg.t1F, '"Orbitron", "Chakra Petch", sans-serif', '800', true, shCol);
        fitText(c, spec.titleLines[1], cx, l2Y, rw, cfg.t2F, '"Orbitron", "Chakra Petch", sans-serif', '900', true, shCol);
        c.fillStyle = '#FACC15'; c.font = `700 ${cfg.statusF}px "Chakra Petch", sans-serif`; drawCleanText(c, statusLine, cx, statusY, true, shCol);
        curY = statusY; if (showStars) { curY = statusY + cfg.g3; drawStarRow(c, b.rating, cx, curY, cfg.starS, '#FACC15', 'rgba(255, 255, 255, 0.22)', 'center', true, shCol); }
      }
      if (rm.isReading) { drawCanvasProgressBar(c, rx + 70, curY + 14, rw - 140, 12, rm.pct, 'rgba(255, 255, 255, 0.18)', '#FACC15'); curY += 26; }
      const footY = curY + footGap;
      c.strokeStyle = 'rgba(255, 248, 245, 0.26)'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(rx + 80, footY - 28); c.lineTo(rightEdge - 80, footY - 28); c.stroke();
      c.fillStyle = '#FDE68A'; c.font = '800 17px "JetBrains Mono", monospace'; drawCleanText(c, rm.isReading ? `${genreTxt}  •  ${rm.pct}% LIDO` : genreTxt, cx, footY + 4, true, shCol);
    }

    c.restore();
    roundRect(c, sx, sy, sw, sh, rad, null, 'rgba(250, 204, 21, 0.45)', 3);
  }

  function renderSingleStickerTemplate(c, index, s, showStats, showStars, overrideSpec = null) {
    if (overrideSpec) { drawStickerSpecialBook(c, s, overrideSpec, showStats, showStars); return; }
    const list = getTemplatesForOccasion('single', s.singleBook), tpl = list[index];
    if (tpl && tpl.specialSpec) drawStickerSpecialBook(c, s, tpl.specialSpec, showStats, showStars);
    else if (index === 0) drawStickerCardHolo(c, s, showStats, showStars);
    else if (index === 1) drawStickerDiarioLab(c, s, showStats, showStars);
    else if (index === 2) drawStickerEditorialGrid(c, s, showStats, showStars);
    else if (index === 3) drawStickerBilheteHolo(c, s, showStats, showStars);
    else if (index === 5) drawStickerOurs(c, s, showStats, showStars);
    else drawStickerCheckpointMint(c, s, showStats, showStars);
  }

  // ROTEADOR DE TEMPLATES
  function renderTemplateByOccasion(c, occasion, index, s, overrideStats = null, overrideStars = null, forceSticker = false, overrideSpec = null) {
    if (c === mainCtx) cancelAnimationFrame(introFrame); // qualquer desenho novo encerra a entrada das capas
    const showStats = overrideStats !== null ? overrideStats : state.showStats;
    const showStars = overrideStars !== null ? overrideStars : state.showStars;
    if (occasion === 'ours') { c.save(); drawOurs(c, index, s); c.restore(); return; }
    if (!s || (occasion !== 'single' && s.totalBooks === 0) || (occasion === 'single' && !s.singleBook)) { drawEmptyStory(c); return; }
    c.save(); c.textAlign = 'left'; c.textBaseline = 'alphabetic';
    if (occasion === 'single') {
      // Prévias da vitrine (overrideStats definido) nunca herdam o formato Adesivo do Estúdio
      const isSticker = forceSticker || (overrideStats === null && state.singleFormat === 'sticker');
      if (isSticker) renderSingleStickerTemplate(c, index, s, showStats, showStars, overrideSpec);
      else {
        const list = getTemplatesForOccasion('single', s.singleBook), tpl = list[index];
        if (tpl && tpl.specialSpec) renderSpecialBookTemplate(c, s, tpl.specialSpec, showStats, showStars);
        else if (index === 0) drawSingleBookWrappedCard(c, s, showStats, showStars);
        else if (index === 1) drawSingleLabClipboard(c, s, showStats, showStars);
        else if (index === 2) drawEditorialGrid(c, s, 'individual', showStats, showStars);
        else if (index === 3) drawSingleBilheteHolo(c, s, showStats, showStars);
        else if (index === 5) drawSingleOurs(c, s, showStats, showStars);
        else if (index === 6 || index === 7) drawResenha(c, s, index === 6, showStats, showStars);
        else drawSingleCheckpointMint(c, s, showStats, showStars);
      }
    } else {
      const own = TEMPLATES_BY_OCCASION[occasion]?.[index]?.id;
      if (own === 'meu-ano') drawMeuAno(c, s, showStats, showStars);
      else if (own === 'diario-mes') drawDiarioMes(c, s, showStats, showStars);
      else switch (index) {
        case 0: drawAnnualMosaico(c, s, showStats, showStars); break;
        case 1: drawTop5WrappedCards(c, s, occasion, showStats, showStars); break;
        case 2: drawEditorialGrid(c, s, occasion === 'monthly' ? 'mensal' : 'anual', showStats, showStars); break;
        case 3: drawAnnualCheckpointMint(c, s, showStats, showStars); break;
        case 4: drawTemplateTicketHolo(c, s, false, showStats, showStars); break;
        case 5: drawTemplateTicketHolo(c, s, true, showStats, showStars); break;
        case 6: drawTemplateStreetMenu(c, s, showStats, showStars); break;
        case 7: drawTemplateWrappedEditorial(c, s, false, showStats, showStars); break;
        case 9: drawTorre(c, s, true, showStats, showStars); break;
        case 10: drawTorre(c, s, false, showStats, showStars); break;
        default: drawTemplateWrappedEditorial(c, s, true, showStats, showStars); break;
      }
    }
    c.restore();
  }
// =========================================================================
  // BUSCA DE LIVRO ÚNICO POR NOME OU ISBN + CARREGAMENTO COM POP-UP
  // =========================================================================
  function searchSpecialCatalog(rawQuery) {
    const qNorm = norm(rawQuery), cleanDigits = String(rawQuery || '').replace(/[-\s]/g, '').toUpperCase();
    const isIsbn = /^(97[89]\d{10}|\d{9}[\dX])$/.test(cleanDigits), pair = isIsbn ? extractIsbnPair(cleanDigits, cleanDigits) : { list: [] };
    return SPECIAL_BOOKS_CATALOG.filter(spec => {
      if (isIsbn) return pair.list.some(code => spec.isbns.includes(code)) || spec.isbns.includes(cleanDigits);
      if (!qNorm) return false;
      // Busca curta ("It") só vale como palavra inteira: senão bate com "colheita".
      return spec.matchTitle(qNorm) || (qNorm.length > 3 ? norm(spec.title).includes(qNorm) : spec.title.split(/\s+/).some(w => norm(w) === qNorm)) || qNorm.includes(norm(spec.shortTitle));
    }).map(spec => ({
      specialId: spec.id, title: spec.title, author: spec.author, pages: spec.pages, days: spec.days,
      genre: spec.genre, isbn10: spec.isbns.find(x => x.length === 10) || '', isbn13: spec.isbns.find(x => x.length === 13) || '',
      isbns: [...spec.isbns], coverUrl: spec.artUrl, source: 'Edição Especial'
    }));
  }

  async function searchBooksOnline(rawQuery) {
    const query = String(rawQuery || '').trim(); if (!query) return [];
    const cleanDigits = query.replace(/[-\s]/g, '').toUpperCase(), isIsbn = /^(97[89]\d{10}|\d{9}[\dX])$/.test(cleanDigits);
    const specialHits = searchSpecialCatalog(query);
    if (isIsbn) {
      const pair = extractIsbnPair(cleanDigits, cleanDigits), targetIsbn = pair.list[0] || cleanDigits;
      const own = (await window.rbSearchHardcover(targetIsbn)).find(b => b.source === 'RetroBook'); // o nosso catálogo tem esta edição
      if (own && !specialHits.length) return [{ ...own, genre: translateGenre(own.genre), isbn10: pair.isbn10, isbns: pair.list }];
      const settled = await Promise.allSettled([tryBrasilAPI(targetIsbn), tryGoogleBooks(targetIsbn), tryAppleBooks(targetIsbn), tryOpenLibrary(targetIsbn)]);
      const hits = settled.filter(r => r.status === 'fulfilled' && r.value).map(r => r.value);
      if (specialHits.length) {
        const sp = specialHits[0], apiCover = hits.find(h => h.coverUrl)?.coverUrl || '';
        return [{ ...sp, coverUrl: apiCover || sp.coverUrl, coverImg: hits.find(h => h.coverImg)?.coverImg || null, source: apiCover ? (hits.find(h => h.coverUrl).source) : sp.source }];
      }
      if (!hits.length) return [];
      return [{
        title: hits.find(h => h.title)?.title || `ISBN ${targetIsbn}`, author: hits.find(h => h.author)?.author || 'Autor Desconhecido',
        pages: hits.find(h => h.pages > 0)?.pages || 0, genre: hits.find(h => h.genre)?.genre || '',
        isbn10: pair.isbn10, isbn13: pair.isbn13, isbns: pair.list,
        coverImg: hits.find(h => h.coverImg)?.coverImg || null, coverUrl: hits.find(h => h.coverUrl)?.coverUrl || '',
        source: hits.find(h => h.coverImg)?.source || hits[0].source
      }];
    }
    // Primeiro o catálogo do site, que já vem filtrado e com a edição em português; as outras fontes só se ele não achar nada.
    const hc = (await window.rbSearchHardcover(query)).map(b => ({ ...b, genre: translateGenre(b.genre) }));
    const [gbRes, apRes, olRes] = hc.length ? [hc, [], []] : await Promise.all([searchGoogleBooksByTitle(query), searchAppleBooksByTitle(query), searchOpenLibraryByTitle(query)]);
    const dedup = new Map(); specialHits.forEach(item => dedup.set(`sp::${item.specialId}`, item));
    [...gbRes, ...apRes, ...olRes].forEach(item => {
      const matchedSpec = getSpecialBookForSearchItem(item);
      if (matchedSpec && dedup.has(`sp::${matchedSpec.id}`)) {
        const prev = dedup.get(`sp::${matchedSpec.id}`);
        if (item.coverUrl && prev.source === 'Edição Especial') { prev.coverUrl = item.coverUrl; prev.source = item.source; }
        return;
      }
      const k = `${norm(item.title)}::${norm(item.author)}`, prev = dedup.get(k);
      if (!prev) dedup.set(k, item);
      else dedup.set(k, { ...prev, pages: prev.pages || item.pages, genre: prev.genre || item.genre, isbn10: prev.isbn10 || item.isbn10, isbn13: prev.isbn13 || item.isbn13, isbns: prev.isbns.length ? prev.isbns : item.isbns, coverUrl: prev.coverUrl || item.coverUrl, source: prev.coverUrl ? prev.source : item.source });
    });
    return Array.from(dedup.values()).sort((a, b) => (Number(Boolean(b.specialId)) - Number(Boolean(a.specialId))) || (Number(Boolean(b.coverUrl)) - Number(Boolean(a.coverUrl))) || (Number(b.pages > 0) - Number(a.pages > 0))).slice(0, 10);
  }

  function renderSearchResultsList(items, containerEl, statusEl, compact = false) {
    if (!items.length) {
      containerEl.innerHTML = ''; containerEl.classList.add('hidden');
      statusEl.textContent = 'Nenhum livro encontrado. Tente outro nome/ISBN ou preencha os dados manualmente.';
      statusEl.classList.remove('hidden'); return;
    }
    statusEl.textContent = `${items.length} ${items.length === 1 ? 'livro encontrado' : 'livros encontrados'} — clique para gerar os modelos:`;
    statusEl.classList.remove('hidden'); containerEl.classList.remove('hidden');
    containerEl.innerHTML = items.map((it, idx) => {
      const sp = getSpecialBookForSearchItem(it);
      return `<button type="button" class="search-result-card" data-ridx="${idx}"><div class="search-result-thumb">${it.coverUrl ? `<img src="${escapeHtml(window.rbThumb(it.coverUrl))}" alt=""${/^https:\/\/assets\.hardcover\.app/.test(it.coverUrl) ? '' : ' crossorigin="anonymous"'} referrerpolicy="no-referrer" loading="lazy" onerror="this.remove();" />` : '<span>CAPA</span>'}</div><div class="search-result-info"><strong>${escapeHtml(it.title)}</strong><span>${escapeHtml(it.author)}</span><div class="search-result-tags">${sp ? `<span class="search-result-tag bonus">★ Modelo Exclusivo</span>` : ''}${it.pages ? `<span class="search-result-tag">${it.pages} págs</span>` : ''}${it.genre ? `<span class="search-result-tag sage">${escapeHtml(it.genre.slice(0, 18))}</span>` : ''}${!compact && it.isbn13 ? `<span class="search-result-tag">${it.isbn13}</span>` : ''}</div></div></button>`;
    }).join('');
    containerEl.querySelectorAll('.search-result-card').forEach(btn => btn.addEventListener('click', async () => {
      const chosen = items[Number(btn.dataset.ridx)]; if (!chosen) return;
      const choice = await askReadingState(chosen);
      if (!choice) return;
      const want = wantedTemplate; wantedTemplate = null;
      await openSingleSearchedBook(chosen, statusEl, want?.format, want ? want.index : null);
      if (choice === 'reading') statusReadingBtn.click();
    }));
  }

  // Pergunta "Lendo agora" ou "Concluída" antes de abrir um Livro Único
  function askReadingState(item) {
    const modal = document.getElementById('readingChoiceModal');
    if (!modal) return Promise.resolve('finished');
    document.getElementById('readingChoiceBook').textContent = `${item.title}${item.author ? ' — ' + item.author : ''}`;
    const coverBox = document.getElementById('readingChoiceCover');
    coverBox.innerHTML = item.coverUrl ? `<img src="${escapeHtml(item.coverUrl)}" alt="" referrerpolicy="no-referrer" onerror="this.remove();" />` : '';
    modal.classList.remove('hidden');
    return new Promise(resolve => {
      const done = (val) => { modal.classList.add('hidden'); modal.removeEventListener('click', onClick); document.removeEventListener('keydown', onKey); resolve(val); };
      const onClick = (e) => {
        if (e.target === modal) return done(null);
        const b = e.target.closest('[data-choice]'); if (b) done(b.dataset.choice === 'cancel' ? null : b.dataset.choice);
      };
      const onKey = (e) => { if (e.key === 'Escape') done(null); };
      modal.addEventListener('click', onClick); document.addEventListener('keydown', onKey);
      setTimeout(() => modal.querySelector('[data-choice="reading"]')?.focus(), 50);
    });
  }

  async function openSingleSearchedBook(item, statusEl = searchStatusMsg, targetFormat = 'story', overrideIndex = null) {
    showBusyModal('Gerando seu layout...', `Buscando capa e montando "${item.title}"...`, 22);
    if (statusEl) { statusEl.textContent = `Carregando modelo e capa para "${item.title}"...`; statusEl.classList.remove('hidden'); }
    try {
      const now = new Date(), dd = String(now.getDate()).padStart(2, '0'), mm = String(now.getMonth() + 1).padStart(2, '0'), yyyy = now.getFullYear();
      const spec = getSpecialBookForSearchItem(item);
      let coverImg = item.coverImg || null, coverUrl = item.coverUrl || '', coverSource = coverImg ? (item.source || 'API') : '';
      const artPromise = spec ? preloadSpecialArt(spec, targetFormat === 'sticker') : Promise.resolve(null);
      if (spec && targetFormat !== 'sticker') preloadSpecialArt(spec, true);
      if (!coverImg && coverUrl && (!spec || coverUrl !== spec.artUrl)) {
        updateBusyModal('Baixando capa em alta resolução...', 46);
        coverImg = await loadCorsImage(coverUrl);
        if (coverImg) coverSource = item.source || 'API';
      }

      const pagesNum = Number(item.pages || 0);
      const startDateFormatted = item.startDateFormatted || '';
      const dateFormatted = item.dateFormatted || `${dd}/${mm}/${yyyy}`;
      const daysCalc = (startDateFormatted && dateFormatted) ? computeDaysBetweenDates(startDateFormatted, dateFormatted) : 0;

      const book = {
        key: `single::${norm(item.title)}::${Date.now()}`, bookId: '', title: item.title || 'Meu Livro', hasExplicitTitle: item.hasExplicitTitle !== false,
        author: item.author || 'Autor Desconhecido', hasExplicitAuthor: item.hasExplicitAuthor !== false,
        isbn10: item.isbn10 || '', isbn13: item.isbn13 || '', isbns: item.isbns || [],
        pages: pagesNum, hasExplicitPages: item.hasExplicitPages !== false && pagesNum > 0,
        currentPage: 0, days: daysCalc, rating: item.rating || 0, status: 'read',
        readingState: 'finished', bookshelves: '', explicitGenre: item.genre || '', year: yyyy, month: now.getMonth(), dayOfWeek: now.getDay(),
        startDateFormatted, dateFormatted, coverImg, coverUrl: coverImg ? coverUrl : '', coverSource
      };

      updateBusyModal('Enriquecendo dados e artes especiais...', 68);
      const [specImg] = await Promise.all([artPromise, !book.coverImg ? enrichBooksCascade([book], 0, 100, 'Busca', performance.now(), true) : Promise.resolve()]);
      if (!book.coverImg) {
        const metaImg = getBookMetaField(book, 'coverImg', null);
        if (metaImg) { book.coverImg = metaImg; book.coverUrl = getBookMetaField(book, 'coverUrl', ''); book.coverSource = getBookMetaField(book, 'coverSource', 'API'); }
        else if (specImg) { book.coverImg = specImg; book.coverUrl = spec.artUrl; book.coverSource = 'Arte Especial'; }
      }
      if (!book.explicitGenre) { const metaGenre = getBookMetaField(book, 'genre', ''); if (metaGenre) book.explicitGenre = metaGenre; }
      if (!book.pages) book.pages = getBookMetaField(book, 'pages', 0);

      updateBusyModal('Renderizando seu layout no Estúdio...', 90);
      state.singleOnlyMode = true; state.occasion = 'single'; state.singleFormat = targetFormat || 'story';
      state.booksAll = [book]; state.selectedBookKey = book.key; state.hasAnyDate = true;
      const activeList = getTemplatesForOccasion('single', book);
      state.activeIndex = overrideIndex !== null ? Math.min(overrideIndex, activeList.length - 1) : (spec ? activeList.length - 1 : 0);

      refreshContextSelectors(); computeStatsDataOnly(); buildThumbnailsStrip();
      updateSummarySentence(); renderGenreEditorUI(); syncSingleStarsUI(); syncSingleEditInputs();

      if (spec) { apiStatusLine.textContent = `★ Modelo exclusivo "${spec.shortTitle}" liberado + ${activeList.length - 1} modelos padrão!`; apiStatusLine.classList.remove('hidden'); }
      else if (book.coverSource) { apiStatusLine.textContent = `Capa carregada via ${book.coverSource} ✓`; apiStatusLine.classList.remove('hidden'); }
      else apiStatusLine.classList.add('hidden');

      closeStudioUploadModal(false);
      switchAppView('studio');
      studioSearchResults.classList.add('hidden'); studioSearchStatus.classList.add('hidden');
      renderAllThumbnails(); renderMainStory(); requestAnimationFrame(introCovers);
      if (statusEl) statusEl.classList.add('hidden');
      updateBusyModal('Layout pronto!', 100);
    } finally {
      hideBusyModal();
    }
  }

  // Estúdio com login: a retrospectiva sai das leituras salvas na conta (a mesma estante do Perfil).
  window.rbStudioArt = occasion => { switchAppView('studio'); loadAccountInStudio(occasion); };
  async function loadAccountInStudio(occasion, index = null, format = 'story', oursOf = null) { // oursOf: ano da Nossa Retrospectiva, sem perguntar
    if (occasion === 'ours') { // completa o lugar de cada livro na saga antes de montar; se falhar, segue sem a saga
      showBusyModal('Montando sua retrospectiva...', 'Conferindo as sagas que você leu...', 6);
      try { await window.rbSyncNow?.(); } finally { hideBusyModal(); }
    }
    const mine = window.rbMyBooks ? window.rbMyBooks() : [];
    if (!mine.length) {
      window.rbPopup({ title: 'Sua conta ainda não tem leituras', text: 'Importe sua estante ou registre uma leitura no Perfil.' }); return;
    }
    const all = [...window.rbReadings(mine), ...mine.filter(b => b.status === 'reading')].map((b, idx) => { // releitura: cada leitura entra no seu ano
        const reading = b.status === 'reading', d = parseDateFlexible(reading ? b.start : b.date) || parseDateFlexible(b.start);
        const pair = extractIsbnPair('', b.isbn || ''), pages = Number(b.pages) || 0;
        return {
          key: `conta::${norm(b.title)}::${norm(b.author)}::${idx}`, bookId: '',
          title: b.title, hasExplicitTitle: true, author: b.author || '', hasExplicitAuthor: Boolean(b.author),
          isbn10: pair.isbn10, isbn13: pair.isbn13, isbns: pair.list,
          pages, hasExplicitPages: pages > 0, currentPage: reading ? Number(b.currentPage) || 0 : 0, progressPct: null, hasCsvProgress: Boolean(b.csvProgress),
          days: b.start && b.date ? computeDaysBetweenDates(b.start, b.date) : 0, times: (b.past?.length || 0) + 1, rating: Number(b.rating) || 0, top: b.top || 0,
          status: reading ? 'currently-reading' : 'read', readingState: reading ? 'reading' : 'finished',
          bookshelves: '', explicitGenre: b.genre === 'Literatura & Ficção' ? '' : b.genre || '', series: b.series || '', saga: b.saga || null, // rótulo genérico que o app gravava antes
          year: d ? d.year : (b.year || null), month: d ? d.month : 0, dayOfWeek: d ? d.dayOfWeek : null,
          startDateFormatted: b.start || '', dateFormatted: reading ? '' : (b.date || ''),
          coverUrl: b.coverUrl || '', origCover: b.cover0 || b.coverUrl || ''
        };
      });
    // Primeiro a pessoa escolhe o ano, o mês ou o livro; só depois carrega as capas do que entrou. A nossa só pergunta o ano a quem leu em mais de um.
    const oursYears = [...new Set(all.filter(b => b.status === 'read' && isOursYear(b.year)).map(b => b.year))], only = oursOf || (oursYears.length === 1 ? oursYears[0] : null);
    if (occasion === 'ours' && !(oursOf ? oursYears.includes(oursOf) : oursYears.length)) { window.rbPopup({ title: `Nenhum livro lido em ${oursEdition()}`, text: 'Registre uma leitura para ver a Nossa Retrospectiva.' }); return; }
    const pick = occasion === 'ours' && only ? { books: all.filter(b => b.status !== 'read' || b.year === only), year: only } : await chooseAccountScope(occasion, all);
    if (!pick) return;
    showBusyModal('Montando sua retrospectiva...', 'Usando as leituras da sua conta...', 10);
    try {
      const startTime = performance.now(), fileLabel = 'Leituras da sua conta';
      state.singleOnlyMode = false; state.singleFormat = format;
      errorBox.classList.add('hidden'); apiStatusLine.classList.add('hidden');
      let books = pick.books; const saga = occasion === 'ours' ? oursSagaOf(all, pick.year) : null;
      updateLoader(14, 'Carregando as capas...', 1, fileLabel);
      if (saga) books = [...new Set([...books, ...saga.books])]; // volumes lidos em outros anos: só entram na saga, as contas são do ano
      for (let i = 0; i < books.length; i += 8) {
        await Promise.all(books.slice(i, i + 8).map(async b => { if (b.coverUrl) b.coverImg = await loadCorsImage(b.coverUrl); }));
      }
      state.booksAll = books; window.rbShelfFromCsv = false;
      state.history = { of: books, all }; // a conta traz só o período; a comparação com o mês anterior precisa do resto
      await enrichBooksCascade(books, 30, 86, fileLabel, startTime, false); // só busca o que faltar (capa ou gênero)

      // Com login, ocultar/revelar só aparece no livro único: nas outras retrospectivas tudo volta a aparecer.
      if (occasion !== 'single') [toggleStatsBtn, toggleStarsBtn].forEach(b => { if (b.textContent === (globalThis.rbT ? rbT('Oculto') : 'Oculto')) b.click(); });
      state.occasion = occasion; state.activeIndex = index || 0; state.templatePicked = index !== null;
      if (pick.year) state.selectedYear = pick.year;
      state.selectedBookKey = (pick.book || books[0]).key;
      refreshContextSelectors();
      if (occasion === 'monthly') { state.selectedMonth = pick.month; monthSelect.value = pick.month; }

      updateLoader(92, 'Montando seus modelos...', 0.2, fileLabel);
      computeStatsDataOnly(); buildThumbnailsStrip(); updateSummarySentence(); renderGenreEditorUI(); syncSingleStarsUI(); syncSingleEditInputs();
      closeStudioUploadModal(false);
      switchAppView('studio');
      renderAllThumbnails(); renderMainStory(); requestAnimationFrame(introCovers);
      updateLoader(100, 'Pronto!', 0, fileLabel); loadingPanel.classList.add('hidden');
      window.rbGuideArt?.();
    } catch (err) {
      console.error(err); loadingPanel.classList.add('hidden');
      errorBox.textContent = `Erro ao montar a retrospectiva: ${err.message || 'tente novamente.'}`;
      errorBox.classList.remove('hidden');
    } finally {
      hideBusyModal();
    }
  }

  // Janela de escolha do Estúdio com login -> {books, year, month, book} ou null (fechou).
  function chooseAccountScope(occasion, all) {
    const reads = all.filter(b => b.status === 'read' && b.year), reading = all.filter(b => b.status === 'currently-reading');
    const years = [...new Set(reads.map(b => b.year))].filter(y => occasion !== 'ours' || isOursYear(y)).sort((a, b) => b - a);
    const dayOf = b => parseDateFlexible(b.dateFormatted)?.day || 0, recent = (a, b) => (b.year * 400 + b.month * 32 + dayOf(b)) - (a.year * 400 + a.month * 32 + dayOf(a));
    const count = n => `${n} ${n === 1 ? 'livro' : 'livros'}`;
    const title = { ours: 'Escolha o ano', annual: 'Escolha o ano', monthly: 'Escolha o mês', single: 'Escolha o livro' }[occasion];
    let body;
    if (occasion === 'single') {
      const list = [...reading, ...[...reads].sort(recent), ...all.filter(b => b.status === 'read' && !b.year)];
      body = `<input type="search" class="rbs-pick-q" placeholder="Buscar na sua estante" aria-label="Buscar na sua estante">
        <div class="rbs-pick-books">${list.map(b => `<button type="button" data-key="${escapeHtml(b.key)}"><span class="c">${b.coverUrl ? `<img src="${escapeHtml(window.rbThumb ? window.rbThumb(b.coverUrl) : b.coverUrl)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : ''}</span><span class="t"><b>${escapeHtml(b.title)}</b><small>${escapeHtml(b.author)}${b.status === 'currently-reading' ? ' • Lendo' : (b.dateFormatted ? ` • ${b.dateFormatted}` : '')}</small></span></button>`).join('')}</div>`;
    } else if (!years.length) {
      body = '<p class="rbp-hint">Suas leituras ainda não têm data de término. Use o Livro único.</p>';
    } else if (occasion !== 'monthly') {
      body = `${occasion === 'ours' ? `<p class="rbp-hint">${oursEdition()} tem Story, carrossel e feed. Os outros anos têm só o Story.</p>` : ''}<div class="rbs-pick-grid">${years.map(y => `<button type="button" data-year="${y}"><b>${y}</b><small>${count(reads.filter(b => b.year === y).length)}</small></button>`).join('')}</div>`;
    } else {
      body = years.map(y => `<h4 class="rbs-pick-y">${y}</h4><div class="rbs-pick-grid">${[...new Set(reads.filter(b => b.year === y).map(b => b.month))].sort((a, b) => b - a)
        .map(m => `<button type="button" data-year="${y}" data-month="${m}"><b>${MONTHS_PT[m]}</b><small>${count(reads.filter(b => b.year === y && b.month === m).length)}</small></button>`).join('')}</div>`).join('');
    }
    return new Promise(resolve => {
      let result = null;
      window.rbOpenDialog(title, `<div class="rbs-pick"><div class="rbp-dlg-head"><h3>${title}</h3>${'<button type="button" class="rbp-x" data-close aria-label="Fechar"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>'}</div>${body}</div>`, d => {
        d.addEventListener('close', () => resolve(result));
        const q = d.querySelector('.rbs-pick-q');
        q?.addEventListener('input', () => { const t = norm(q.value); d.querySelectorAll('.rbs-pick-books button').forEach(btn => { btn.hidden = Boolean(t) && !norm(btn.innerText).includes(t); }); });
        d.addEventListener('click', e => {
          const btn = e.target.closest('[data-key], [data-year]'); if (!btn) return;
          if (btn.dataset.key) {
            const book = all.find(b => b.key === btn.dataset.key);
            result = { books: [book], book, year: book.year || null };
          } else {
            const year = Number(btn.dataset.year), month = btn.dataset.month != null ? Number(btn.dataset.month) : null;
            const inScope = b => b.year === year && (month == null || b.month === month);
            result = { books: [...all.filter(b => b.status === 'read' && inScope(b)), ...reading], year, month };
          }
          d.close();
        });
      });
    });
  }

  async function runBookSearchFlow(query, statusEl, resultsEl, btnEl, compact = false) {
    const q = String(query || '').trim();
    if (!q) { statusEl.textContent = 'Digite o nome do livro ou um ISBN para buscar.'; statusEl.classList.remove('hidden'); return; }
    const oldTxt = btnEl ? btnEl.textContent : ''; if (btnEl) { btnEl.disabled = true; btnEl.textContent = 'Buscando...'; }
    resultsEl.classList.add('hidden'); statusEl.textContent = `Buscando "${q}" nas bibliotecas...`; statusEl.classList.remove('hidden');
    try { const results = await searchBooksOnline(q); renderSearchResultsList(results, resultsEl, statusEl, compact); }
    finally { if (btnEl) { btnEl.disabled = false; btnEl.textContent = oldTxt; } }
  }

  // =========================================================================
  // SPLASH INICIAL ("RetroBook" COM ÍCONES) + FAIXA INTERATIVA DO INÍCIO
  // =========================================================================
  const PIX = {
    plane:  ['..........','........kk','......kkbk','....kkbbk.','..kkbbbbk.','kkbbbbbk..','..kkkbbk..','....kbk...','.....kk...','..........'],
    book:   ['.kkkkkkkk.','kwwwwwwwwk','kwbbbbbbwk','kwwwwwwwwk','kwbbbbbbwk','kwwwwwwwwk','kwbbbbbbwk','kwwwwwwwwk','.kkkkkkkk.','..........'],
    mark:   ['..kkkkkk..','..kbbbbk..','..kbbwbk..','..kbbbbk..','..kbbbbk..','..kbbbbk..','..kbb..k..','..kb...k..','..k....k..','..........'],
    star:   ['....kk....','....kk....','.kkkkkkkk.','..kbbbbk..','...kbbk...','..kbwwbk..','.kk....kk.','.k......k.','..........','..........'],
    heart:  ['..........','.kk...kk..','kbbk.kbbk.','kbwbkbbbk.','kbbbbbbbk.','.kbbbbbk..','..kbbbk...','...kbk....','....k.....','..........'],
    eye:    ['..........','...kkkk...','.kkwwwwkk.','kwwbbbbwwk','kwbbkkbbwk','kwbbkkbbwk','kwwbbbbwwk','.kkwwwwkk.','...kkkk...','..........'],
    crown:  ['..........','k...k...k.','kk.kkk.kk.','kbkbbbkbk.','kbbbbbbbk.','kbbwbwbbk.','kbbbbbbbk.','kkkkkkkkk.','kbbbbbbbk.','kkkkkkkkk.'],
    floppy: ['kkkkkkkkk.','kbbkkkkbbk','kbbkwwkbbk','kbbkkkkbbk','kbbbbbbbbk','kbwwwwwwbk','kbwkkkkwbk','kbwwwwwwbk','kbwwwwwwbk','kkkkkkkkkk'],
    cloud:  ['..........','...kkk....','..kwwwk...','.kwwwwwkk.','.kwwwwwwwk','kwwwwwwwwk','kwwbwwwbwk','.kkkkkkkk.','..........','..........']
  };
  const ICON_ORDER = ['plane', 'book', 'mark', 'star', 'heart', 'eye', 'crown', 'floppy', 'cloud'];
  function pixelSvg(name) {
    const rows = PIX[name] || PIX.plane; let rects = '';
    rows.forEach((row, y) => {
      let x = 0;
      while (x < row.length) {
        const c = row[x]; let e = x; while (e < row.length && row[e] === c) e++;
        if (c !== '.') rects += `<rect x="${x}" y="${y}" width="${e - x}" height="1" fill="${c === 'k' ? 'currentColor' : (c === 'b' ? '#B85D3B' : '#FAF9F6')}"/>`;
        x = e;
      }
    });
    return `<svg viewBox="0 0 10 10" shape-rendering="crispEdges">${rects}</svg>`;
  }

  const GF_FAN_PRESETS = {
    mix: [
      { occ: 'annual', idx: 0 }, { occ: 'annual', idx: 1 }, { occ: 'annual', idx: 2 },
      { occ: 'special', idx: 1 }, { occ: 'annual', idx: 7 }, { occ: 'special', idx: 2 },
      { occ: 'single', idx: 1 }, { occ: 'special', idx: 0 }
    ],
    annual: [0, 1, 2, 3, 4, 5, 6, 7].map(i => ({ occ: 'annual', idx: i })),
    monthly: [0, 1, 2, 3, 4, 5, 6, 8].map(i => ({ occ: 'monthly', idx: i })),
    single: [0, 1, 2, 3, 4, 0, 1, 2].map(i => ({ occ: 'single', idx: i })),
    special: [0, 1, 2, 3, 4, 5, 6, 7].map(i => ({ occ: 'special', idx: i }))
  };
  const STRIP_SLOT = [0, 1, 2, 3, -3, -2, -1, -4];
  const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
  const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  const ease = (t) => 1 - Math.pow(1 - clamp(t), 3);
  const easeBack = (t) => { const c = 1.4, x = clamp(t) - 1; return 1 + (c + 1) * x * x * x + c * x * x; };
  const put = (el, prop, v) => { if (!el.__gf) el.__gf = {}; if (el.__gf[prop] === v) return; el.__gf[prop] = v; el.style.setProperty(prop, v); };
  function wrapSlot(start, off) { return ((((start - off + 4) % 8) + 8) % 8) - 4; }

  function runSplashIntro() {
    const chars = Array.from('RetroBook');
    const h1Row = document.getElementById('gfH1Row'), h1Meas = document.getElementById('gfH1Meas'), gfPlane = document.getElementById('gfPlane');
    const h1 = rbSplash ? rbSplash.querySelector('.gf-h1') : null;
    if (!rbSplash || !h1Row || !h1Meas || !h1) { document.body.classList.remove('is-splashing'); return; }

    gfPlane.innerHTML = pixelSvg('plane');
    h1Row.innerHTML = chars.map((c, i) => `<span class="gf-slot ${i < 5 ? 'is-retro' : 'is-book'}${i === 5 ? ' is-gap' : ''}" data-s="0"><span class="gf-ic">${pixelSvg(ICON_ORDER[i % ICON_ORDER.length])}</span><span class="gf-ch">${c}</span></span>`).join('');
    h1Meas.innerHTML = chars.map((c, i) => `<span class="${i < 5 ? 'is-retro' : 'is-book'}${i === 5 ? ' is-gap' : ''}">${c}</span>`).join('');

    const slots = Array.from(h1Row.querySelectorAll('.gf-slot'));
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const S = { pop0: 70, popStep: 24, morph0: 230, morphStep: 62 };
    const popAt = chars.map((_, i) => S.pop0 + i * S.popStep);
    const morphAt = chars.map((_, i) => S.morph0 + i * S.morphStep);
    const ICON_EM = 0.9, slotState = chars.map(() => -1);
    let letterEm = [];

    const measureLetters = () => {
      const fs = parseFloat(getComputedStyle(h1Meas).fontSize) || 1;
      letterEm = Array.from(h1Meas.children).map(c => c.getBoundingClientRect().width / fs);
    };
    const setSlot = (i, s, instant = false) => {
      if (slotState[i] === s) return; slotState[i] = s;
      const el = slots[i]; el.classList.toggle('gf-now', instant); el.dataset.s = String(s);
      el.style.width = ((s === 0 ? 0 : (s === 1 ? ICON_EM : letterEm[i])) || 0).toFixed(3) + 'em';
    };

    measureLetters();
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        measureLetters();
        chars.forEach((_, i) => { const s = slotState[i]; slotState[i] = -1; setSlot(i, s < 0 ? 2 : s, true); });
      });
    }

    const finishSplash = () => {
      if (!rbSplash || rbSplash.dataset.done === '1') return;
      rbSplash.dataset.done = '1';
      put(gfPlane, 'opacity', '0');
      rbSplash.classList.add('is-leaving');
      document.body.classList.remove('is-splashing');
      setTimeout(() => {
        rbSplash.classList.add('hidden');
        if (window.__rbResizeGf) window.__rbResizeGf();
      }, 380);
    };

    if (reduce) {
      chars.forEach((_, i) => setSlot(i, 2, true));
      setTimeout(finishSplash, 420);
      return;
    }

    chars.forEach((_, i) => setSlot(i, 0, true));
    const t0 = performance.now(), exitTime = 1360;
    const step = (now) => {
      const t = now - t0;
      chars.forEach((_, i) => {
        const s = t >= morphAt[i] ? 2 : (t >= popAt[i] ? 1 : 0);
        setSlot(i, s, i === 0 && s === 1 && t < S.pop0 + 130);
      });

      const pt = (t - 20) / 260;
      if (pt > 0 && pt < 1) {
        const fs = parseFloat(getComputedStyle(h1).fontSize), s0 = slots[0].getBoundingClientRect();
        const Wv = window.innerWidth, Hv = window.innerHeight;
        const ex = s0.left + (ICON_EM * fs) / 2, ey = s0.top + s0.height / 2, e = ease(pt);
        const p0 = [-0.06 * Wv, 0.56 * Hv], p1 = [0.32 * Wv, 0.20 * Hv], p2 = [0.14 * Wv, 0.48 * Hv], p3 = [ex, ey];
        const bz = (a, b, c, d, s) => (1 - s) ** 3 * a + 3 * (1 - s) ** 2 * s * b + 3 * (1 - s) * s * s * c + s ** 3 * d;
        const x = bz(p0[0], p1[0], p2[0], p3[0], e), y = bz(p0[1], p1[1], p2[1], p3[1], e), e2 = Math.min(1, e + 0.01);
        const ang = (Math.atan2(bz(p0[1], p1[1], p2[1], p3[1], e2) - y, bz(p0[0], p1[0], p2[0], p3[0], e2) - x) * 180) / Math.PI, sz = fs * 0.72;
        put(gfPlane, 'width', sz.toFixed(1) + 'px'); put(gfPlane, 'height', sz.toFixed(1) + 'px');
        put(gfPlane, 'transform', `translate3d(${(x - sz / 2).toFixed(1)}px,${(y - sz / 2 + fs * 0.03).toFixed(1)}px,0) rotate(${(ang * (1 - smooth(0.75, 1, e))).toFixed(1)}deg)`);
        put(gfPlane, 'opacity', '1');
      } else put(gfPlane, 'opacity', '0');

      if (t >= exitTime) { finishSplash(); return; }
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
function getActiveFanSpec() {
    return GF_FAN_PRESETS[demoLanding.homeFanMode] || GF_FAN_PRESETS.mix;
  }

  function buildHomeFanDOM() {
    const cardsMount = document.getElementById('gfCardsMount');
    if (!cardsMount) return [];
    const specs = getActiveFanSpec();
    cardsMount.innerHTML = specs.map((sp, i) => `<figure class="gf-card" data-occ="${sp.occ}" data-idx="${sp.idx}" title="Clique para ampliar"><canvas width="270" height="480" id="gfCardCanvas-${i}"></canvas></figure>`).join('');
    const cards = Array.from(cardsMount.querySelectorAll('.gf-card'));
    cards.forEach(el => {
      let tx = 0, ty = 0, moved = false;
      el.addEventListener('touchstart', (e) => { if (e.touches[0]) { tx = e.touches[0].clientX; ty = e.touches[0].clientY; moved = false; } }, { passive: true });
      el.addEventListener('touchmove', (e) => { if (e.touches[0] && (Math.abs(e.touches[0].clientX - tx) > 10 || Math.abs(e.touches[0].clientY - ty) > 10)) moved = true; }, { passive: true });
      el.addEventListener('click', () => { if (!moved) openTemplatePreviewModal(el.dataset.occ, Number(el.dataset.idx)); moved = false; });
    });
    return cards;
  }

  function startHomeFanMotion() {
    const deckStrip = document.getElementById('gfDeckStrip');
    if (!deckStrip) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let Wv = 0, cw = 128, ch = 228, stepX = 152, stripW = 900, stripH = 258, narrow = false, lastMeasuredW = 0;
    let cards = buildHomeFanDOM();
    let t0 = performance.now(), running = true, rafId = 0;

    const measure = (force = false) => {
      if (state.activeView !== 'home') return;
      const curW = deckStrip.clientWidth || window.innerWidth;
      if (!curW || (!force && lastMeasuredW === curW)) return;
      lastMeasuredW = curW; Wv = curW; narrow = Wv < 680;
      cw = narrow ? Math.min(Wv * 0.32, 132) : Math.min(Wv * 0.15, 168);
      ch = cw * (16 / 9);
      stepX = cw + (narrow ? 14 : 24);
      stripH = Math.round(ch + (narrow ? 26 : 38));
      document.documentElement.style.setProperty('--gf-cw', cw.toFixed(1) + 'px');
      document.documentElement.style.setProperty('--gf-strip-h', stripH + 'px');
      stripW = deckStrip.clientWidth || Wv;
    };

    const scheduleFrame = () => { if (!rafId && running && state.activeView === 'home') rafId = requestAnimationFrame(frame); };
    const frame = (now) => {
      rafId = 0; if (!running || state.activeView !== 'home') return;
      const yScroll = window.scrollY || document.documentElement.scrollTop || 0;
      const off = (reduce ? 0 : (now - t0) * 0.0002) + yScroll * 0.0045;
      const curStripW = deckStrip.clientWidth || stripW;
      cards.forEach((el, i) => {
        const slot = wrapSlot(STRIP_SLOT[i], off);
        const x = curStripW / 2 + slot * stepX;
        const waveY = Math.sin(slot * 0.85 + off * 0.45) * (narrow ? 4 : 7);
        const y = stripH / 2 + waveY;
        const tilt = 0; // artes retas na página inicial nova
        const op = 1 - smooth(3.15, 3.85, Math.abs(slot));
        put(el, 'opacity', op.toFixed(3));
        put(el, 'z-index', String(10 + Math.round(4 - Math.abs(slot))));
        put(el, 'transform', `translate3d(${(x - cw / 2).toFixed(1)}px,${(y - ch / 2).toFixed(1)}px,0) rotate(${tilt.toFixed(2)}deg)`);
      });
      scheduleFrame();
    };

    measure(true);
    scheduleFrame();
    new ResizeObserver(() => measure(false)).observe(deckStrip);
    new IntersectionObserver(es => {
      const vis = es.some(e => e.isIntersecting); running = vis;
      if (vis) scheduleFrame();
    }, { rootMargin: '120px 0px' }).observe(deckStrip);

    window.__rbResizeGf = () => { measure(true); running = true; scheduleFrame(); };
    window.__rbRebuildHomeFan = () => {
      cards = buildHomeFanDOM();
      renderIntroFanCanvases();
      measure(true);
      scheduleFrame();
    };
  }

  if (homeFanModePills) {
    homeFanModePills.querySelectorAll('.home-mode-pill').forEach(btn => {
      btn.addEventListener('click', () => {
        homeFanModePills.querySelectorAll('.home-mode-pill').forEach(b => b.classList.remove('is-active'));
        btn.classList.add('is-active');
        demoLanding.homeFanMode = btn.dataset.fan || 'mix';
        if (window.__rbRebuildHomeFan) window.__rbRebuildHomeFan();
      });
    });
  }

  function renderIntroFanCanvases() {
    if (!landingReady) return;
    getActiveFanSpec().forEach((sp, i) => {
      const cv = document.getElementById(`gfCardCanvas-${i}`); if (!cv) return;
      const ctx = cv.getContext('2d'); ctx.save(); ctx.clearRect(0, 0, cv.width, cv.height);
      ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; ctx.scale(0.25, 0.25);
      if (sp.occ === 'special') {
        const spec = SPECIAL_BOOKS_CATALOG[sp.idx];
        if (spec) { preloadSpecialArt(spec, false); renderSpecialBookTemplate(ctx, buildSpecialPreviewStats(spec), spec, true, true); }
      } else renderTemplateByOccasion(ctx, sp.occ, sp.idx, demoLanding.statsByOccasion[sp.occ], true, true, false);
      ctx.restore();
    });
  }

  function renderHomeStickerCanvases() {
    if (!landingReady) return;
    const cv0 = document.getElementById('homeStickerCanvas0');
    if (cv0 && demoLanding.statsByOccasion.single) {
      const c0 = cv0.getContext('2d'); c0.save(); c0.clearRect(0, 0, cv0.width, cv0.height);
      c0.imageSmoothingEnabled = true; c0.imageSmoothingQuality = 'high'; c0.scale(0.4, 0.4);
      renderTemplateByOccasion(c0, 'single', 0, demoLanding.statsByOccasion.single, true, true, true);
      c0.restore();
    }
    const cv1 = document.getElementById('homeStickerCanvas1');
    const sp1 = SPECIAL_BOOKS_CATALOG[1];
    if (cv1 && sp1) {
      preloadSpecialArt(sp1, true);
      const c1 = cv1.getContext('2d'); c1.save(); c1.clearRect(0, 0, cv1.width, cv1.height);
      c1.imageSmoothingEnabled = true; c1.imageSmoothingQuality = 'high'; c1.scale(0.4, 0.4);
      renderSingleStickerTemplate(c1, 5, buildSpecialPreviewStats(sp1), true, true, sp1);
      c1.restore();
    }
  }

  // GALERIA REAL & MODAL DE PREVIEW
  function getShowcaseItems(filter) {
    const specialItems = SPECIAL_BOOKS_CATALOG.map((sp, i) => ({ occ: 'special', idx: i, name: sp.shortTitle, title: 'Edição Especial', occLabel: 'Especial', specialSpec: sp }));
    const baseStickerItems = STICKER_TEMPLATES.map((t, i) => ({ occ: 'sticker', idx: i, name: t.name, title: 'Adesivo 3:1', occLabel: 'Adesivo 3:1', isSticker: true, specialSpec: null }));
    const specialStickerItems = SPECIAL_BOOKS_CATALOG.map((sp, i) => ({ occ: 'sticker', idx: STICKER_TEMPLATES.length + i, name: `★ ${sp.shortTitle}`, title: 'Adesivo Especial 3:1', occLabel: 'Especial 3:1', isSticker: true, specialSpec: sp }));
    const stickerItems = [...baseStickerItems, ...specialStickerItems];

    if (filter === 'special') return specialItems;
    if (filter === 'sticker') return stickerItems;
    if (filter === 'all') return [
      ...TEMPLATES_BY_OCCASION.annual.map((t, i) => ({ occ: 'annual', idx: i, occLabel: 'Anual / Mensal', ...t })),
      ...TORRE_TEMPLATES.map((t, i) => ({ occ: 'monthly', idx: SHARED_RETRO_TEMPLATES.length + i, occLabel: 'Mensal', title: 'Retrospectiva Mensal', ...t })),
      ...TEMPLATES_BY_OCCASION.single.map((t, i) => ({ occ: 'single', idx: i, occLabel: 'Livro Único', ...t })),
      ...stickerItems, ...specialItems
    ];
    const labelMap = { annual: 'Anual', monthly: 'Mensal', single: 'Livro Único' };
    return TEMPLATES_BY_OCCASION[filter].map((t, i) => ({ occ: filter, idx: i, occLabel: labelMap[filter], ...t }));
  }
  function buildRealShowcaseGrid() {
    const items = getShowcaseItems(demoLanding.showcaseFilter);
    realShowcaseGrid.innerHTML = items.map(it => {
      const cw = it.isSticker ? 300 : 270, ch = it.isSticker ? 100 : 480;
      const cls = it.isSticker ? (it.specialSpec ? 'is-sticker is-special' : 'is-sticker') : (it.occ === 'special' ? 'is-special' : '');
      return `<div class="real-template-item ${cls}" data-occ="${it.occ}" data-idx="${it.idx}" role="button" tabindex="0"><div class="real-canvas-wrap ${it.isSticker ? 'is-sticker-wrap' : ''}"><canvas width="${cw}" height="${ch}" id="showcaseCanvas-${it.occ}-${it.idx}"></canvas></div><div class="real-template-meta"><strong>${escapeHtml(it.name)}</strong><span>${escapeHtml(it.occLabel)}</span></div></div>`;
    }).join('');
    realShowcaseGrid.querySelectorAll('.real-template-item').forEach(el => {
      const openFn = () => openTemplatePreviewModal(el.dataset.occ, Number(el.dataset.idx));
      el.addEventListener('click', openFn);
      el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openFn(); } });
    });
    renderRealShowcaseCanvases();
  }
  function renderRealShowcaseCanvases() {
    if (!landingReady) return;
    getShowcaseItems(demoLanding.showcaseFilter).forEach(it => {
      const cv = document.getElementById(`showcaseCanvas-${it.occ}-${it.idx}`); if (!cv) return;
      const ctx = cv.getContext('2d'); ctx.save(); ctx.clearRect(0, 0, cv.width, cv.height);
      ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
      if (it.isSticker) {
        ctx.scale(0.2, 0.2);
        if (it.specialSpec) { preloadSpecialArt(it.specialSpec, true); renderSingleStickerTemplate(ctx, 5, buildSpecialPreviewStats(it.specialSpec), true, true, it.specialSpec); }
        else renderTemplateByOccasion(ctx, 'single', it.idx, demoLanding.statsByOccasion.single, true, true, true);
      } else if (it.occ === 'special' && it.specialSpec) {
        ctx.scale(0.25, 0.25); preloadSpecialArt(it.specialSpec, false);
        renderSpecialBookTemplate(ctx, buildSpecialPreviewStats(it.specialSpec), it.specialSpec, true, true);
      } else {
        ctx.scale(0.25, 0.25); renderTemplateByOccasion(ctx, it.occ, it.idx, demoLanding.statsByOccasion[it.occ], true, true, false);
      }
      ctx.restore();
    });
  }
  document.querySelectorAll('.showcase-pills button').forEach(btn => {
    btn.textContent += ` (${getShowcaseItems(btn.dataset.preview).length})`;
    btn.addEventListener('click', () => {
      document.querySelectorAll('.showcase-pills button').forEach(b => b.classList.remove('active'));
      btn.classList.add('active'); demoLanding.showcaseFilter = btn.dataset.preview; buildRealShowcaseGrid();
    });
  });

  function openTemplatePreviewModal(occ, idx) {
    if (occ === 'sticker') {
      modalCanvas.width = SW; modalCanvas.height = SH; modalCanvasWrap.classList.add('is-sticker');
      const n = STICKER_TEMPLATES.length;
      if (idx >= n) {
        const spec = SPECIAL_BOOKS_CATALOG[idx - n]; if (!spec) return;
        modalContext = { occasion: 'single', index: 5, specialSpec: spec, isSticker: true };
        previewModalTitle.textContent = `Adesivo 3:1 — ${spec.title}`;
        preloadSpecialArt(spec, true); renderSingleStickerTemplate(modalCtx, 5, buildSpecialPreviewStats(spec), true, true, spec);
      } else {
        modalContext = { occasion: 'single', index: idx, specialSpec: null, isSticker: true };
        const item = STICKER_TEMPLATES[idx];
        previewModalTitle.textContent = `Adesivo 3:1 — ${item.name}`;
        renderTemplateByOccasion(modalCtx, 'single', idx, demoLanding.statsByOccasion.single, true, true, true);
      }
      previewModal.classList.remove('hidden'); scheduleScrollSync(); return;
    }
    modalCanvas.width = W; modalCanvas.height = H; modalCanvasWrap.classList.remove('is-sticker');
    if (occ === 'special') {
      const spec = SPECIAL_BOOKS_CATALOG[idx]; if (!spec) return;
      modalContext = { occasion: 'special', index: idx, specialSpec: spec, isSticker: false };
      previewModalTitle.textContent = `Edição Especial — ${spec.title}`;
      preloadSpecialArt(spec, false); renderSpecialBookTemplate(modalCtx, buildSpecialPreviewStats(spec), spec, true, true);
      previewModal.classList.remove('hidden'); scheduleScrollSync(); return;
    }
    modalContext = { occasion: occ, index: idx, specialSpec: null, isSticker: false };
    const item = TEMPLATES_BY_OCCASION[occ][idx];
    previewModalTitle.textContent = `${item.title} — ${item.name}`;
    renderTemplateByOccasion(modalCtx, occ, idx, demoLanding.statsByOccasion[occ], true, true, false);
    previewModal.classList.remove('hidden'); scheduleScrollSync();
  }
  function closePreviewModal() { previewModal.classList.add('hidden'); scheduleScrollSync(); }
  closeModalBtn.addEventListener('click', closePreviewModal);
  previewModal.addEventListener('click', (e) => { if (e.target === previewModal) closePreviewModal(); });

  let iosSaveActiveUrls = [];
  function closeIosSaveModal() {
    iosSaveModal.classList.add('hidden');
    iosSaveList.innerHTML = '';
    setTimeout(() => { iosSaveActiveUrls.forEach(u => { try { URL.revokeObjectURL(u); } catch (_) {} }); iosSaveActiveUrls = []; }, 1500);
    scheduleScrollSync();
  }
  closeIosSaveModalBtn.addEventListener('click', closeIosSaveModal);
  iosSaveModal.addEventListener('click', (e) => { if (e.target === iosSaveModal) closeIosSaveModal(); });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (!iosSaveModal.classList.contains('hidden')) closeIosSaveModal();
      else if (!previewModal.classList.contains('hidden')) closePreviewModal();
      else if (!studioUploadModal.classList.contains('hidden')) closeStudioUploadModal(true);
    }
  });

  modalTryStudioBtn.addEventListener('click', () => {
    closePreviewModal();
    if (modalContext.specialSpec) {
      showBusyModal('Gerando seu layout...', 'Preparando o modelo selecionado no Estúdio...', 16);
      const sp = modalContext.specialSpec, i13 = sp.isbns.find(x => x.length === 13) || '', i10 = sp.isbns.find(x => x.length === 10) || '';
      openSingleSearchedBook({ specialId: sp.id, title: sp.title, author: sp.author, pages: sp.pages, days: sp.days, genre: sp.genre, isbn10: i10, isbn13: i13, isbns: [...sp.isbns], coverUrl: sp.artUrl, source: 'Edição Especial' }, null, modalContext.isSticker ? 'sticker' : 'story');
      return;
    }
    // Com livros na conta, monta com eles; sem, a pessoa importa a estante ou busca um livro e o modelo escolhido já abre pronto.
    const { occasion, index, isSticker } = modalContext, format = isSticker ? 'sticker' : 'story';
    if (window.rbMyBooks?.().length && window.rbMe) { switchAppView('studio'); loadAccountInStudio(occasion, index, format); return; }
    openStudioUploadModal(occasion === 'single' ? 'single-search' : 'maratona');
    wantedTemplate = { occasion, index, format };
  });

  // Demonstrações da página inicial e da Galeria: só na primeira vez que alguém abre uma delas
  // (quem já entrou na conta abre no Feed e não paga esse custo ao recarregar).
  var landingReady = false;
  function ensureLandingDemos() { if (!landingReady) { landingReady = true; initLandingDemos(); } }
  // No Estúdio, os modelos da galeria só são desenhados quando a pessoa rola até perto deles.
  new IntersectionObserver((es, io) => { if (es.some(e => e.isIntersecting)) { io.disconnect(); ensureLandingDemos(); renderRealShowcaseCanvases(); } }, { rootMargin: '300px' }).observe(document.getElementById('vitrine'));
  function initLandingDemos() {
    const { books, highlightMonth } = createRandom2026Books(16);
    const readPool = books.filter(b => b.status === 'read');
    const singlePick = readPool[Math.floor(Math.random() * readPool.length)] || books[0];
    demoLanding.booksAll = books;
    demoLanding.demoMonth = highlightMonth;
    demoLanding.demoSingleKey = singlePick?.key || '';

    const rebuild = () => {
      demoLanding.statsByOccasion.annual = buildStatsObject(demoLanding.booksAll, 'annual', 2026, 0, demoLanding.demoSingleKey, 'Leitor', true);
      demoLanding.statsByOccasion.monthly = buildStatsObject(demoLanding.booksAll, 'monthly', 2026, demoLanding.demoMonth, demoLanding.demoSingleKey, 'Leitor', true);
      demoLanding.statsByOccasion.single = buildStatsObject(demoLanding.booksAll, 'single', 2026, demoLanding.demoMonth, demoLanding.demoSingleKey, 'Leitor', true);
      if (demoLanding.statsByOccasion.single?.singleBook) demoLanding.statsByOccasion.single.singleBook.review = 'Aqui entra a sua resenha: o que você achou da história, dos personagens e do final.';
    };
    rebuild();
    startHomeFanMotion();
    renderIntroFanCanvases();
    renderHomeStickerCanvases();
    buildRealShowcaseGrid();
    enrichBooksCascade(books, 0, 100, 'Demo ISBN', performance.now(), true, () => {
      rebuild(); renderIntroFanCanvases(); renderHomeStickerCanvases(); renderRealShowcaseCanvases();
    });
  }
// =========================================================================
  // CONTROLES DO ESTÚDIO & EXPORTAÇÃO PNG (PC, ANDROID E iOS)
  // =========================================================================
  function isStickerMode() { return state.occasion === 'single' && state.singleFormat === 'sticker'; }
  function getActiveTemplatesList() { return getTemplatesForOccasion(state.occasion, state.stats?.singleBook || null); }
  function syncCanvasFormatUI() {
    const sticker = isStickerMode(), ours = state.occasion === 'ours', targetW = sticker ? SW : W, targetH = sticker ? SH : (ours ? oursH() : H);
    if (storyCanvas.width !== targetW || storyCanvas.height !== targetH) { storyCanvas.width = targetW; storyCanvas.height = targetH; }
    storyFrame.classList.toggle('is-sticker', sticker); storyFrame.classList.toggle('is-feed', ours && state.oursFormat !== 'story');
    oursFormatTabs.querySelectorAll('button').forEach(b => { const on = b.dataset.ours === state.oursFormat; b.classList.toggle('active', on); b.setAttribute('aria-pressed', on); });
    fmtStoryBtn.classList.toggle('active', !sticker); fmtStickerBtn.classList.toggle('active', sticker);
    if (downloadCurrentLabel) downloadCurrentLabel.textContent = ours ? { story: 'Baixar Story (PNG)', carousel: 'Baixar este slide (PNG)', feed: 'Baixar Feed (PNG)' }[state.oursFormat] : sticker ? 'Baixar Adesivo (PNG)' : 'Baixar Story (PNG)';
    const pub = document.getElementById('studioPublishBtn'), single = state.occasion === 'single' && state.stats?.singleBook;
    if (pub) {
      pub.hidden = !single;
      pub.textContent = sticker ? 'Publicar adesivo no feed' : 'Postar livro no feed'; pub.dataset.sticker = sticker ? '1' : ''; // o texto muda com o idioma
      document.getElementById('studioStoryNote').hidden = Boolean(single) || ours;
    }
  }
  function updateStageCounter() {
    const list = getActiveTemplatesList();
    stageCounter.textContent = `( ${String(state.activeIndex + 1).padStart(2, '0')} / ${String(list.length).padStart(2, '0')} )`;
    downloadAllBtn.classList.toggle('hidden', list.length <= 1);
    downloadAllBtn.textContent = isStickerMode() ? `Baixar os ${list.length} adesivos` : `Baixar os ${list.length} ${state.occasion === 'ours' ? 'slides' : 'modelos'}`;
  }
  // Modelo que abre primeiro no ano e no mês, até a pessoa escolher outro. 1 ou 2 livros: Editorial (capas grandes com título); 4 ou 5: Top 5 (um cartão por livro); 3, ou 6 em diante: Mosaico.
  function suggestsTemplate() { return !state.templatePicked && ['annual', 'monthly'].includes(state.occasion) && Boolean(state.stats?.totalBooks); }
  function suggestedTemplateIndex(n) { const id = n <= 2 ? 'editorial-grid' : n === 4 || n === 5 ? 'top5-cards' : 'mosaico-glow'; return SHARED_RETRO_TEMPLATES.findIndex(t => t.id === id); }
  function syncTemplateUI() {
    const list = getActiveTemplatesList(), item = list[state.activeIndex], n = state.stats?.totalBooks;
    gallerySubtitle.textContent = suggestsTemplate() ? `Sugerido para ${n} ${n === 1 ? 'livro' : 'livros'}. ${item.sub}` : item.sub;
    previewNav.hidden = list.length < 2; previewTemplateName.textContent = item.name;
    thumbsStrip.querySelectorAll('.thumb-card').forEach((b, i) => b.classList.toggle('active', i === state.activeIndex));
    const on = thumbsStrip.children[state.activeIndex]; // rola só a fita: scrollIntoView moveria a página
    if (on) { const a = on.getBoundingClientRect(), z = thumbsStrip.getBoundingClientRect(); thumbsStrip.scrollLeft += a.left + a.width / 2 - z.left - z.width / 2; }
    updateStageCounter();
  }
  function selectTemplate(idx) { state.activeIndex = idx; state.templatePicked = true; syncTemplateUI(); renderMainStory(); }
  function stepTemplate(dir) {
    const n = getActiveTemplatesList().length; if (n < 2 || !state.stats) return;
    selectTemplate((state.activeIndex + dir + n) % n);
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) storyCanvas.animate([{ transform: `translateX(${dir * 36}px)`, opacity: 0.35 }, { transform: 'none', opacity: 1 }], { duration: 220, easing: 'ease-out' });
  }
  function buildThumbnailsStrip() {
    const list = getActiveTemplatesList(), sticker = isStickerMode();
    state.activeSpecialKey = state.occasion === 'single' ? (getSpecialBookForBook(state.stats?.singleBook)?.id || null) : null;
    const rm = state.occasion === 'single' ? getSingleReadingMetrics(state.stats?.singleBook) : null;
    galleryTitle.textContent = sticker ? (rm?.isReading ? 'Lendo Agora • Adesivo 3:1' : 'Livro Único • Adesivo 3:1') : (state.occasion === 'single' && rm?.isReading ? 'Leitura em Andamento' : list[0].title);
    if (suggestsTemplate()) { state.suggestedFor = state.stats.totalBooks; state.activeIndex = suggestedTemplateIndex(state.suggestedFor); }
    if (state.activeIndex >= list.length) state.activeIndex = 0;
    syncCanvasFormatUI();

    const feed = state.occasion === 'ours' && state.oursFormat !== 'story', cw = sticker ? 300 : 270, ch = sticker ? 100 : (feed ? 338 : 480);
    studioGrid.classList.toggle('is-one', list.length < 2);
    thumbsStrip.innerHTML = list.map((v, idx) => `
      <button type="button" class="thumb-card ${v.isBonus ? 'is-bonus' : ''} ${idx === state.activeIndex ? 'active' : ''}" data-idx="${idx}">
        <div class="thumb-frame ${sticker ? 'is-sticker' : feed ? 'is-feed' : ''}"><canvas width="${cw}" height="${ch}" id="thumbCanvas-${idx}"></canvas></div>
        <span class="thumb-label">${escapeHtml(v.name)}</span>
      </button>
    `).join('');

    thumbsStrip.querySelectorAll('.thumb-card').forEach(btn => {
      btn.addEventListener('click', () => selectTemplate(Number(btn.dataset.idx)));
    });
    syncTemplateUI();
  }
  function renderSingleThumbnail(idx) {
    const tc = document.getElementById(`thumbCanvas-${idx}`); if (!tc) return;
    const tctx = tc.getContext('2d'), sticker = isStickerMode(), sc = sticker ? 0.2 : 0.25;
    tctx.save(); tctx.clearRect(0, 0, tc.width, tc.height);
    tctx.imageSmoothingEnabled = true; tctx.imageSmoothingQuality = 'high'; tctx.scale(sc, sc);
    renderTemplateByOccasion(tctx, state.occasion, idx, state.stats); tctx.restore();
  }
  function renderAllThumbnails() { getActiveTemplatesList().forEach((_, idx) => renderSingleThumbnail(idx)); }
  // Capas entrando uma a uma quando a arte acaba de ser montada. O modelo é desenhado de novo, sem as capas, num canvas à parte:
  // isso diz onde cada capa fica e o que há atrás dela. A arte final (e a baixada) é sempre a de renderMainStory.
  // Chamar no quadro seguinte: switchAppView('studio') também redesenha a arte nele.
  function introCovers() {
    const { width: cw, height: ch } = storyCanvas, covers = new Set((state.booksAll || []).map(b => b.coverImg).filter(Boolean)), spots = [];
    if (!covers.size || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const copy = () => Object.assign(document.createElement('canvas'), { width: cw, height: ch });
    const done = copy(), bare = copy(), bc = bare.getContext('2d'), draw = bc.drawImage;
    done.getContext('2d').drawImage(storyCanvas, 0, 0);
    bc.setTransform(mainCtx.getTransform());
    bc.drawImage = (img, ...a) => {
      const [x, y, w, h] = a.length === 8 ? a.slice(4) : a, m = bc.getTransform();
      const quad = [[x, y], [x + w, y], [x + w, y + h], [x, y + h]].map(([px, py]) => [m.a * px + m.c * py + m.e, m.b * px + m.d * py + m.f]);
      const area = Math.abs(m.a * m.d - m.b * m.c) * w * h;
      if (!covers.has(img) || !(area < cw * ch * 0.45)) return draw.call(bc, img, ...a); // fundo desfocado não é capa
      spots.push(quad);
    };
    try { renderTemplateByOccasion(bc, state.occasion, state.activeIndex, state.stats); } catch { return; }
    if (!spots.length) return;
    const step = Math.min(110, 1000 / spots.length), dur = 420, ease = k => 1 - (1 - k) ** 3;
    const clip = q => { mainCtx.beginPath(); q.forEach(([x, y], i) => mainCtx[i ? 'lineTo' : 'moveTo'](x, y)); mainCtx.closePath(); mainCtx.clip(); };
    const piece = (src, q) => { // só o retângulo da capa, para não copiar a arte inteira a cada quadro
      const xs = q.map(p => p[0]), ys = q.map(p => p[1]), x = Math.max(0, Math.floor(Math.min(...xs))), y = Math.max(0, Math.floor(Math.min(...ys)));
      const w = Math.min(cw, Math.ceil(Math.max(...xs))) - x, h = Math.min(ch, Math.ceil(Math.max(...ys))) - y;
      clip(q); if (w > 0 && h > 0) mainCtx.drawImage(src, x, y, w, h, x, y, w, h);
    };
    const paint = t => {
      mainCtx.save(); mainCtx.setTransform(1, 0, 0, 1, 0, 0); mainCtx.drawImage(done, 0, 0);
      spots.forEach((q, i) => {
        const k = ease(Math.min(1, Math.max(0, (t - i * step) / dur))); if (k === 1) return;
        mainCtx.save(); piece(bare, q); mainCtx.restore();
        if (!k) return;
        const cx = (q[0][0] + q[2][0]) / 2, cy = (q[0][1] + q[2][1]) / 2, z = 0.9 + 0.1 * k;
        mainCtx.save(); mainCtx.globalAlpha = k; mainCtx.translate(cx, cy + (1 - k) * 30); mainCtx.scale(z, z); mainCtx.translate(-cx, -cy); piece(done, q); mainCtx.restore();
      });
      mainCtx.restore();
    };
    let t0 = 0; const asked = performance.now(), end = spots.length * step + dur;
    const tick = now => {
      const b = storyCanvas.getBoundingClientRect(); // começa quando um pedaço da arte está na tela e nada a cobre
      if (!t0 && b.top < innerHeight - 100 && b.bottom > 0 && !document.querySelector('dialog[open]')) t0 = now;
      const t = t0 ? now - t0 : now - asked > 4000 ? end : 0; if (t) paint(t); // ninguém olhou em 4 s: mostra a arte pronta
      if (t < end) introFrame = requestAnimationFrame(tick);
    };
    paint(0); introFrame = requestAnimationFrame(tick);
  }
  function renderMainStory() { syncCanvasFormatUI(); syncOpinionBox(); renderTemplateByOccasion(mainCtx, state.occasion, state.activeIndex, state.stats); }

  function refreshContextSelectors() {
    const readBooks = state.booksAll.filter(b => b.status === 'read');
    const readYears = [...new Set(readBooks.filter(b => b.year).map(b => b.year))].sort((a, b) => b - a);
    state.hasAnyDate = readYears.length > 0;
    if (!state.hasAnyDate) { yearSelect.innerHTML = `<option value="all">Todo o histórico</option>`; state.selectedYear = 'all'; }
    else {
      yearSelect.innerHTML = readYears.map(y => `<option value="${y}">${y}</option>`).join('') + `<option value="all">Todos os anos</option>`;
      if (!readYears.includes(state.selectedYear)) state.selectedYear = readYears[0];
      yearSelect.value = state.selectedYear; populateMonthsForYear(state.selectedYear);
    }
    const singlePool = state.booksAll.filter(b => b.status === 'read' || b.status === 'currently-reading');
    const pool = singlePool.length ? singlePool : state.booksAll;
    bookSelect.innerHTML = pool.map(b => {
      const tag = b.status === 'currently-reading' ? ' [Lendo]' : '';
      return `<option value="${escapeHtml(b.key)}">${escapeHtml(b.title)} — ${escapeHtml(b.author)}${tag}</option>`;
    }).join('');
    if (!pool.some(b => b.key === state.selectedBookKey) && pool[0]) state.selectedBookKey = pool[0].key;
    bookSelect.value = state.selectedBookKey || ''; updateOccasionVisibility();
  }
  function updateOccasionVisibility() {
    document.querySelectorAll('.rbs-acc').forEach(b => b.classList.toggle('is-on', !state.singleOnlyMode && b.dataset.acc === state.occasion));
    studioGrid.dataset.occ = state.occasion; studioGrid.classList.toggle('is-loose', state.singleOnlyMode); // is-loose: livro avulso, sem dados da conta
    occOursBtn.classList.toggle('hidden', state.singleOnlyMode); occOursBtn.classList.toggle('active', state.occasion === 'ours');
    const ours = state.occasion === 'ours', past = ours && oursYear() !== oursEdition(); // ano anterior: só Story, sem a escolha de formato
    oursFormatTabs.classList.toggle('hidden', state.singleOnlyMode || !ours || past); studioGrid.classList.toggle('is-past', past);
    if (state.singleOnlyMode) {
      state.occasion = 'single';
      occAnnualBtn.classList.add('hidden'); occMonthlyBtn.classList.add('hidden');
      occSingleBtn.classList.remove('hidden'); occSingleBtn.classList.add('active');
      occasionTabs.classList.add('single-only');
      singleFormatTabs.classList.remove('hidden'); singleStatusTabs.classList.remove('hidden');
      studioQuickSearchBox.classList.remove('hidden'); studioSingleEditBox.classList.remove('hidden');
      yearSelect.classList.add('hidden'); monthSelect.classList.add('hidden'); bookSelect.classList.add('hidden');
      singleStarsPicker.classList.remove('hidden'); return;
    }
    occAnnualBtn.classList.remove('hidden'); occMonthlyBtn.classList.remove('hidden'); occasionTabs.classList.remove('single-only');
    singleFormatTabs.classList.toggle('hidden', state.occasion !== 'single');
    singleStatusTabs.classList.toggle('hidden', state.occasion !== 'single');
    studioQuickSearchBox.classList.add('hidden');
    studioSingleEditBox.classList.toggle('hidden', state.occasion !== 'single');
    occAnnualBtn.classList.toggle('active', state.occasion === 'annual');
    occMonthlyBtn.classList.toggle('active', state.occasion === 'monthly');
    occSingleBtn.classList.toggle('active', state.occasion === 'single');
    yearSelect.classList.toggle('hidden', state.occasion === 'single');
    [...yearSelect.options].forEach(o => { o.hidden = o.disabled = ours && !isOursYear(o.value); }); // a nossa não tem "Todos os anos" nem ano em andamento
    monthSelect.classList.toggle('hidden', state.occasion !== 'monthly' || state.selectedYear === 'all');
    bookSelect.classList.toggle('hidden', state.occasion !== 'single');
    singleStarsPicker.classList.toggle('hidden', state.occasion !== 'single');
  }
  function populateMonthsForYear(year) {
    if (year === 'all') return;
    const yearRead = state.booksAll.filter(b => b.status === 'read' && b.year === Number(year)), monthsPresent = new Set(yearRead.map(b => b.month));
    monthSelect.innerHTML = MONTHS_PT.map((m, idx) => `<option value="${idx}">${m}${yearRead.filter(b => b.month === idx).length ? ` (${yearRead.filter(b => b.month === idx).length})` : ' (0)'}</option>`).join('');
    const best = [...monthsPresent].sort((a, b) => b - a)[0] ?? 0; state.selectedMonth = best; monthSelect.value = best;
  }
  function switchOccasion(newOccasion) {
    if (state.singleOnlyMode && newOccasion !== 'single') return;
    state.occasion = newOccasion; state.activeIndex = 0; state.templatePicked = false;
    const last = newOccasion === 'ours' && !isOursYear(state.selectedYear) && [...yearSelect.options].find(o => isOursYear(o.value)); // "Todos os anos" ou ano em andamento: vai para o último que terminou
    if (last) { state.selectedYear = Number(last.value); yearSelect.value = last.value; populateMonthsForYear(state.selectedYear); }
    updateOccasionVisibility();
    computeStatsDataOnly(); buildThumbnailsStrip();
    updateSummarySentence(); renderGenreEditorUI(); syncSingleStarsUI(); syncSingleEditInputs();
    renderAllThumbnails(); renderMainStory();
  }
  function switchSingleFormat(newFmt) {
    if (state.singleFormat === newFmt) return;
    const id = getActiveTemplatesList()[state.activeIndex]?.id; state.singleFormat = newFmt;
    state.activeIndex = Math.max(0, getActiveTemplatesList().findIndex(t => t.id === id)); // o número do modelo especial muda de um formato para o outro
    buildThumbnailsStrip(); renderAllThumbnails(); renderMainStory();
  }
  function setInputSourceMode(mode) {
    state.sourceType = mode;
    srcMaratonaBtn.classList.toggle('active', mode === 'maratona');
    srcGenericBtn.classList.toggle('active', mode === 'generic');
    srcSingleSearchBtn.classList.toggle('active', mode === 'single-search');
    errorBox.classList.add('hidden'); loadingPanel.classList.add('hidden');
    csvHelp.classList.toggle('hidden', mode === 'single-search');
    if (mode === 'single-search') {
      dropZone.classList.add('hidden'); pasteBox.classList.add('hidden'); singleSearchPanel.classList.remove('hidden');
      if (!window.matchMedia('(pointer: coarse)').matches) setTimeout(() => { try { bookSearchInput.focus({ preventScroll: true }); } catch (_) {} }, 60);
    } else {
      singleSearchPanel.classList.add('hidden'); dropZone.classList.remove('hidden');
      sourceTip.textContent = mode === 'maratona'
        ? 'Separa livros concluídos, em andamento, lista de desejos e desistências automaticamente, além de buscar capas pelo ISBN e título.'
        : 'Compatível com CSVs separados por vírgula ou ponto-e-vírgula (Excel) em português ou inglês.';
    }
  }

  srcMaratonaBtn.addEventListener('click', () => setInputSourceMode('maratona'));
  srcGenericBtn.addEventListener('click', () => setInputSourceMode('generic'));
  srcSingleSearchBtn.addEventListener('click', () => setInputSourceMode('single-search'));
  singleSearchForm.addEventListener('submit', (e) => { e.preventDefault(); runBookSearchFlow(bookSearchInput.value, searchStatusMsg, bookSearchResults, bookSearchBtn, false); });
  manualSingleBtn.addEventListener('click', () => {
    openSingleSearchedBook({ title: bookSearchInput.value.trim() || 'Meu Livro', author: 'Autor(a)', pages: 240, genre: 'Literatura', isbn10: '', isbn13: '', isbns: [], coverUrl: '', source: '' }, searchStatusMsg, 'story');
  });
  studioSearchForm.addEventListener('submit', (e) => { e.preventDefault(); runBookSearchFlow(studioSearchInput.value, studioSearchStatus, studioSearchResults, document.getElementById('studioSearchBtn'), true); });

  function updateActiveSingleBook(mutator) {
    const book = state.booksAll.find(b => b.key === state.selectedBookKey) || state.booksAll[0]; if (!book) return;
    mutator(book); computeStatsAndRender();
  }
  statusFinishedBtn.addEventListener('click', () => updateActiveSingleBook(b => {
    b.readingState = 'finished'; b.status = 'read';
    if (!b.dateFormatted) b.dateFormatted = getTodayFormatted();
    b.days = (b.startDateFormatted && b.dateFormatted) ? computeDaysBetweenDates(b.startDateFormatted, b.dateFormatted) : 0;
  }));
  statusReadingBtn.addEventListener('click', () => updateActiveSingleBook(b => {
    b.readingState = 'reading'; b.status = 'currently-reading';
    if (!b.currentPage && b.pages > 0) b.currentPage = Math.max(1, Math.round(b.pages * 0.35));
    b.days = b.startDateFormatted ? computeDaysBetweenDates(b.startDateFormatted, getTodayFormatted()) : 0;
  }));

  editSingleTitle.addEventListener('input', () => updateActiveSingleBook(b => { b.title = editSingleTitle.value || 'Livro'; b.hasExplicitTitle = true; }));
  editSingleAuthor.addEventListener('input', () => updateActiveSingleBook(b => { b.author = editSingleAuthor.value || 'Autor Desconhecido'; b.hasExplicitAuthor = true; }));
  editSinglePages.addEventListener('input', () => updateActiveSingleBook(b => {
    b.pages = Math.max(0, parseInt(editSinglePages.value, 10) || 0); b.hasExplicitPages = true;
    if (b.pages > 0 && b.currentPage > b.pages) b.currentPage = b.pages;
  }));
  editSingleGenre.addEventListener('input', () => updateActiveSingleBook(b => { b.explicitGenre = editSingleGenre.value.trim(); b.ownGenre = !!b.explicitGenre; }));
  editSingleCurrentPage.addEventListener('input', () => updateActiveSingleBook(b => {
    let val = Math.max(0, parseInt(editSingleCurrentPage.value, 10) || 0);
    if (b.pages > 0) val = Math.min(b.pages, val);
    b.currentPage = val;
  }));
  editSingleStartDate.addEventListener('input', () => {
    autoMaskDateInput(editSingleStartDate);
    updateActiveSingleBook(b => {
      b.startDateFormatted = editSingleStartDate.value.trim();
      const endTarget = b.readingState === 'reading' ? getTodayFormatted() : b.dateFormatted;
      b.days = (b.startDateFormatted && endTarget) ? computeDaysBetweenDates(b.startDateFormatted, endTarget) : 0;
    });
  });
  editSingleDate.addEventListener('input', () => {
    autoMaskDateInput(editSingleDate);
    updateActiveSingleBook(b => {
      const val = editSingleDate.value.trim(); b.dateFormatted = val;
      const parsed = parseDateFlexible(val); if (parsed) { b.year = parsed.year; b.month = parsed.month; b.dayOfWeek = parsed.dayOfWeek; }
      b.days = (b.startDateFormatted && b.dateFormatted) ? computeDaysBetweenDates(b.startDateFormatted, b.dateFormatted) : 0;
    });
  });
  editSingleCoverBtn.addEventListener('click', () => editSingleCoverInput.click());
  editSingleCoverInput.addEventListener('change', (e) => {
    const file = e.target.files[0]; if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const dataUrl = ev.target.result, img = new Image();
      img.onload = () => {
        updateActiveSingleBook(b => { b.artCover = null; b.coverImg = img; b.coverUrl = dataUrl; b.coverSource = 'Capa local'; });
        apiStatusLine.textContent = 'Capa local aplicada ✓'; apiStatusLine.classList.remove('hidden');
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file); editSingleCoverInput.value = '';
  });

  togglePasteBtn.addEventListener('click', () => pasteBox.classList.toggle('hidden'));
  processPasteBtn.addEventListener('click', () => { const txt = pasteTextarea.value.trim(); if (txt) processRawTextWithProgress(txt, 'Texto colado manualmente', performance.now(), 20); else showImportError('Você ainda não colou nada.', 'Cole a lista na caixa acima, com os nomes das colunas na primeira linha.'); });
  csvTemplateBtn.addEventListener('click', async () => {
    const csv = '\ufeff' + ['Título;Autor;ISBN;Páginas;Status;Data início;Data término;Nota;Gênero', 'Dom Casmurro;Machado de Assis;;256;Lido;02/01/2026;15/01/2026;5;Clássicos'].join('\r\n');
    if (await window.rbDownloadFile(new Blob([csv], { type: 'text/csv;charset=utf-8' }), 'retrobook-planilha-modelo.csv') === 'saved') window.rbToast?.('Planilha pronta! Confira nos seus downloads.');
  });
  csvInput.addEventListener('change', (e) => { const file = e.target.files[0]; if (file) processFileWithProgress(file); csvInput.value = ''; });
  dropZone.addEventListener('dragover', (e) => { e.preventDefault(); dropZone.classList.add('dragover'); });
  dropZone.addEventListener('dragleave', () => dropZone.classList.remove('dragover'));
  dropZone.addEventListener('drop', (e) => { e.preventDefault(); dropZone.classList.remove('dragover'); const file = e.dataTransfer.files[0]; if (file) processFileWithProgress(file); });
  occOursBtn.addEventListener('click', () => switchOccasion('ours'));
  oursFormatTabs.addEventListener('click', e => {
    const fmt = e.target.closest('[data-ours]')?.dataset.ours; if (!fmt || fmt === state.oursFormat) return;
    state.oursFormat = fmt; state.activeIndex = 0; buildThumbnailsStrip(); renderAllThumbnails(); renderMainStory();
  });
  document.getElementById('previewPrevBtn').addEventListener('click', () => stepTemplate(-1));
  document.getElementById('previewNextBtn').addEventListener('click', () => stepTemplate(1));
  // Deslizar a prévia troca de modelo. O CSS (touch-action: pan-y) deixa a rolagem vertical com o navegador, que cancela o gesto.
  let swipe = null;
  const endSwipe = () => { swipe = null; storyCanvas.style.transform = ''; };
  storyFrame.addEventListener('pointerdown', e => { if (e.isPrimary && e.button === 0) swipe = { id: e.pointerId, x: e.clientX, y: e.clientY }; else endSwipe(); });
  storyFrame.addEventListener('pointermove', e => {
    if (!swipe || e.pointerId !== swipe.id) return;
    const dx = e.clientX - swipe.x;
    if (Math.abs(dx) > 8 && !storyFrame.hasPointerCapture(e.pointerId)) storyFrame.setPointerCapture(e.pointerId);
    if (!previewNav.hidden) storyCanvas.style.transform = `translateX(${dx * 0.4}px)`;
  });
  storyFrame.addEventListener('pointerup', e => {
    if (!swipe || e.pointerId !== swipe.id) return;
    const dx = e.clientX - swipe.x, dy = e.clientY - swipe.y; endSwipe();
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.2) stepTemplate(dx < 0 ? 1 : -1);
  });
  storyFrame.addEventListener('pointercancel', endSwipe);
  occAnnualBtn.addEventListener('click', () => switchOccasion('annual'));
  occMonthlyBtn.addEventListener('click', () => switchOccasion('monthly'));
  occSingleBtn.addEventListener('click', () => switchOccasion('single'));
  fmtStoryBtn.addEventListener('click', () => switchSingleFormat('story'));
  fmtStickerBtn.addEventListener('click', () => switchSingleFormat('sticker'));
  yearSelect.addEventListener('change', () => { state.selectedYear = yearSelect.value === 'all' ? 'all' : Number(yearSelect.value); populateMonthsForYear(state.selectedYear); if (state.occasion === 'ours') return switchOccasion('ours'); updateOccasionVisibility(); computeStatsAndRender(); });
  monthSelect.addEventListener('change', () => { state.selectedMonth = Number(monthSelect.value); computeStatsAndRender(); });
  bookSelect.addEventListener('change', () => { state.selectedBookKey = bookSelect.value; computeStatsAndRender(); });
  singleStarsPicker.querySelectorAll('.star-pick').forEach(btn => {
    btn.addEventListener('click', () => { const val = Number(btn.dataset.val), book = state.booksAll.find(b => b.key === state.selectedBookKey); if (book) { book.rating = book.rating === val ? 0 : val; computeStatsAndRender(); } });
  });
  readerNameInput.addEventListener('input', () => { state.readerName = readerNameInput.value; computeStatsAndRender(); });
  toggleStatsBtn.addEventListener('click', () => {
    state.showStats = !state.showStats;
    toggleStatsBtn.classList.toggle('is-on', state.showStats); toggleStatsBtn.classList.toggle('is-off', !state.showStats);
    toggleStatsBtn.textContent = state.showStats ? 'Visível' : 'Oculto'; toggleStatsBtn.setAttribute('aria-pressed', String(state.showStats));
    renderAllThumbnails(); renderMainStory();
  });
  toggleStarsBtn.addEventListener('click', () => {
    state.showStars = !state.showStars;
    toggleStarsBtn.classList.toggle('is-on', state.showStars); toggleStarsBtn.classList.toggle('is-off', !state.showStars);
    toggleStarsBtn.textContent = state.showStars ? 'Visível' : 'Oculto'; toggleStarsBtn.setAttribute('aria-pressed', String(state.showStars));
    renderAllThumbnails(); renderMainStory();
  });

  function canvasToPngDataAndBlob(canvas) {
    const dataUrl = canvas.toDataURL('image/png');
    const b64 = dataUrl.split(',')[1];
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return { dataUrl, blob: new Blob([bytes], { type: 'image/png' }) };
  }
  function triggerBlobDownload(blob, filename) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url; link.download = filename; link.rel = 'noopener'; link.style.display = 'none';
    document.body.appendChild(link); link.click();
    setTimeout(() => { if (link.parentNode) link.parentNode.removeChild(link); }, 1000);
    setTimeout(() => URL.revokeObjectURL(url), 45000);
  }
  // No app Android o WebView ignora links de download: grava no cache e abre o "Compartilhar" do sistema, como na exportação do CSV.
  // Devolve 'shared', 'canceled' ou '' (fora do app, ou se o app não conseguiu).
  async function shareInApp(items) {
    const P = window.Capacitor?.Plugins;
    if (!P?.Filesystem || !P?.Share) return '';
    try {
      const files = [];
      for (const { blob, filename } of items) {
        const data = await new Promise((ok, no) => { const fr = new FileReader(); fr.onload = () => ok(fr.result.split(',')[1]); fr.onerror = () => no(fr.error); fr.readAsDataURL(blob); });
        files.push((await P.Filesystem.writeFile({ path: filename, data, directory: 'CACHE' })).uri);
      }
      hideBusyModal(); // a janela do sistema assume daqui
      await P.Share.share({ title: items.length > 1 ? 'RetroBook' : items[0].filename, files });
      return 'shared';
    } catch (e) {
      if (/cancel/i.test(String(e?.message || e))) return 'canceled';
      console.error('Compartilhar no app:', e); return '';
    }
  }
  // Salva os arquivos pelo caminho que funciona no aparelho. Devolve 'shared', 'canceled', 'saved' ou 'failed'.
  async function saveFiles(items) {
    const shared = await shareInApp(items);
    if (shared) return shared;
    for (const [i, it] of items.entries()) { if (i) await sleep(500); triggerBlobDownload(it.blob, it.filename); }
    if (!window.Capacitor?.isNativePlatform?.()) return 'saved';
    window.rbPopup({ title: 'Não foi possível salvar pelo app', text: 'Atualize o RetroBook ou abra retrobookapp.pages.dev no navegador do celular para baixar.' });
    return 'failed';
  }
  window.rbDownloadFile = (blob, filename) => saveFiles([{ blob, filename }]);
  window.rbLoadImage = loadCorsImage;
  window.rbBookStory = item => openSingleSearchedBook(item, null, 'story');
  // Compartilhar perfil: foto, nome, números, estante e convite, tudo no centro, no visual da Nossa Retrospectiva. Perfil privado manda `books` vazia.
  window.rbProfileStory = async ({ name, handle, avatar, mine, read, pages, avg, books }) => {
    await loadOursFonts();
    const [face, ...covers] = await Promise.all([avatar && loadCorsImage(avatar.replace(/=s\d+-c$/, '=s560-c')), ...books.map(b => loadCorsImage(b.coverUrl))]); // a foto do Google vem com 96 px
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d'), x = W / 2, n = books.length, words = name.trim().split(/\s+/), end = words.pop();
    oPaper(c, W, H, [[900, 230, O_RGB[0]], [120, 920, O_RGB[2]], [960, 1650, O_RGB[1]]]);
    c.font = 'italic 600 34px "Fraunces", Georgia, serif'; const retro = c.measureText('Retro').width; c.font = oSans(28, 800); oBrand(c, x - (56 + retro + c.measureText('Book').width) / 2, 130);
    const r = n ? 152 : 200, cy = (n ? 236 : 420) + r; let y = cy + r + 40;
    oThread(c, oCurve([[-160, cy - 60], [240, cy + 66], [840, cy - 66], [1240, cy + 60]]), W);
    c.save(); oShadow(c, 44, 22, 'rgba(31,27,24,0.4)'); c.fillStyle = OC.bg; c.beginPath(); c.arc(x, cy, r, 0, Math.PI * 2); c.fill(); c.restore();
    drawSignAvatar(c, x - r + 11, cy, (r - 11) * 2, face, name.trim()[0].toUpperCase());
    y = oRich(c, `${words.join(' ')} *${end}*`.trim(), x, y, OIN, 132, { title: true, maxLines: 2, align: 'center' }) + 44;
    oText(c, `@${handle}`, x, y, oSans(32, 600), OC.muted, 'center');
    const nums = [read && [oNum(read), read === 1 ? 'livro lido' : 'livros lidos'], pages && [oNum(pages), pages === 1 ? 'página' : 'páginas'], avg && [oNum(avg, 1), 'nota média']].filter(Boolean);
    if (nums.length) y += 160;
    let ns = 100; for (c.font = oSerif(ns); nums.some(([v]) => c.measureText(v).width > OIN / nums.length - 40); c.font = oSerif(ns)) ns -= 2;
    nums.forEach(([v, l], i) => { const nx = OM + OIN * (i + 0.5) / nums.length; oText(c, v, nx, y, oSerif(ns), i ? OC.ink : OC.accent, 'center'); oText(c, l, nx, y + 48, oSans(28), OC.muted, 'center'); });
    if (n) { // a estante: capas em pé no fio, como no Meu Ano
      const w = 202, gap = (OIN - w * 4) / 3, floor = y + 156 + w * 1.5; oThread(c, () => floor + 18, W);
      books.forEach((b, i) => {
        const bx = x + (i - (n - 1) / 2) * (w + gap); oCover(c, { ...b, coverImg: covers[i] }, bx, floor - w * 0.75, w, 0, i);
        if (b.now) oPill(c, 'Lendo', bx, floor - w * 1.5 - 38, 24, OC.accent, '#FFFFFF', 'center');
      });
      y = floor + 18;
    }
    y = oRich(c, n ? (mine ? 'Vem ver a minha *estante*' : 'Vem ver essa *estante*') : mine ? 'Me segue no *RetroBook*' : 'Siga no *RetroBook*', x, y + (n ? 70 : 150), OIN, 84, { title: true, maxLines: 1, align: 'center' }) + 34;
    roundRect(c, OM, y, OIN, 104, 52, OC.accent); oLine(c, `${location.host}/@${handle}`, x, y + 65, OIN - 90, 38, 24, z => oSans(z, 700), '#FFFFFF', 'center'); // aqui a pessoa cola a figurinha de link
    return new Promise((ok, no) => cv.toBlob(b => b ? ok(b) : no(new Error('png')), 'image/png'));
  };
  // Story do Clube do Livro. kind: 'junto' (capa e turma), 'podio' (os três primeiros) ou 'ficha' (na linha da Resenha Clara).
  // d: {club, photo, title, author, cover, start, end, me: quem compartilha} mais o story do servidor (functions/_placar.js, storyOf): o que vier null não aparece.
  window.rbClubStory = async (kind, d) => {
    await loadOursFonts();
    const img = u => !u ? null : u.startsWith('/') ? new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = u; }) : loadCorsImage(u.replace(/=s\d+-c$/, '=s400-c'));
    const list = kind === 'podio' ? d.podium : d.faces, max = kind === 'junto' ? 7 : 14, shown = list.slice(0, d.readers > max ? max - 1 : max);
    const [photo, mine, coverImg, ...pics] = await Promise.all([img(d.photo), img(d.me?.avatar), loadCorsImage(d.cover), ...shown.map(p => img(p.avatar))]);
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d'), b = { title: oPlain(d.title), author: d.author || '', coverImg };
    const TONS = ['#B85D3B', '#3F634D', '#D9953B', '#5E4A6E', '#2B4C65', '#8F3D34', '#6B7A3E'], plural = (n, a, z) => `${oNum(n)} ${n === 1 ? a : z}`;
    const face = (p, i, x, y, r, ring) => { // p.more: quantas pessoas não couberam ou não podem aparecer
      c.save(); oShadow(c, r * 0.4, r * 0.18, 'rgba(31,27,24,0.28)'); c.beginPath(); c.arc(x, y, r * 1.09, 0, Math.PI * 2); c.fillStyle = '#FFFFFF'; c.fill(); c.restore();
      if (ring) { c.beginPath(); c.arc(x, y, r * 1.16, 0, Math.PI * 2); c.strokeStyle = ring; c.lineWidth = r * 0.09; c.stroke(); }
      if (pics[i] && !p.more) return drawSignAvatar(c, x - r, y, r * 2, pics[i]);
      c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fillStyle = p.more ? '#EFE7DC' : p.name ? TONS[i % TONS.length] : '#A79D92'; c.fill();
      const t = p.more ? `+${p.more}` : p.name ? [...p.name][0].toUpperCase() : '?'; oText(c, t, x, y + r * (p.more ? 0.22 : 0.3), p.more ? oSans(r * 0.62, 700) : oSerif(r * 0.86), p.more ? OC.ink : OC.bg, 'center');
    };
    const crew = shown.concat(d.readers > shown.length ? [{ more: d.readers - shown.length }] : []);
    const row = (ps, from, x0, x1, r, y, label) => { const step = Math.min(r * 2 + 74, (x1 - x0 - r * 2.18) / Math.max(1, ps.length - 1)), left = label ? x0 + r * 1.09 : (x0 + x1 - step * (ps.length - 1)) / 2; ps.forEach((p, i) => { const x = left + i * step; face(p, from + i, x, y(x), r); if (label && p.name) label(p, x, step); }); };
    const tag = (name, pic, x, cy, r, maxW, align) => {
      let t = name; c.save(); c.font = oSans(30, 700); if (c.measureText(t).width > maxW) { while (t.length > 1 && c.measureText(`${t}…`).width > maxW) t = t.slice(0, -1).trimEnd(); t += '…'; } const w = c.measureText(t).width; c.restore();
      const x0 = align === 'right' ? x - w - r * 2 - 18 : x; drawSignAvatar(c, x0, cy, r * 2, pic, [...name.replace(/^@/, '')][0].toUpperCase()); oText(c, t, x0 + r * 2 + 18, cy + 11, oSans(30, 700), OC.ink);
    };
    const club = (...a) => tag(d.club, photo, ...a), person = (...a) => d.me && tag(d.me.handle ? `@${d.me.handle}` : d.me.name || 'Leitor', mine, ...a);
    const invite = () => { person(OM, 1802, 26, 430); oText(c, 'Faça o seu clube no RetroBook', W - OM, 1812, oSans(26, 600), OC.accent, 'right'); };

    if (kind === 'junto') {
      oPaper(c, W, H, [[880, 260, O_RGB[0]], [120, 1000, O_RGB[2]], [960, 1650, O_RGB[1]]]); oBrand(c, OM, 110); club(W - OM, 131, 26, 500, 'right');
      oRich(c, 'Lemos *juntos.*', W / 2, 214, OIN, 164, { title: true, maxLines: 1, align: 'center' }); oCover(c, b, W / 2, 800, 470, -4);
      const y = oCurve([[-140, 1190], [200, 1282], [540, 1240], [880, 1290], [1220, 1200]]); oThread(c, y, W); row(crew, 0, OM, W - OM, 50, y);
      const t = oRich(c, b.title, W / 2, 1388, OIN, 66, { title: true, maxLines: 2, align: 'center' }); oLine(c, b.author, W / 2, t + 38, OIN, 30, 22, z => oSans(z), OC.muted, 'center');
      const nums = [[oNum(d.readers), d.readers === 1 ? 'leitor' : 'leitores', OC.ink], [oNum(d.days), d.days === 1 ? 'dia de leitura' : 'dias de leitura', OC.accent], d.rating && [oNum(d.rating, 1), 'nota do clube', OC.sage]].filter(Boolean);
      nums.forEach(([n, l, col], i) => { const last = i === nums.length - 1, x = !i ? OM : last ? W - OM : W / 2, al = !i ? 'left' : last ? 'right' : 'center'; oText(c, n, x, 1672, oSerif(92), col, al, -2); oText(c, l, x, 1718, oSans(26), OC.muted, al); });
      invite();
    } else if (kind === 'podio') {
      oPaper(c, W, H, [[160, 300, O_RGB[2]], [980, 900, O_RGB[0]], [120, 1700, O_RGB[1]]]); oBrand(c, OM, 110); club(W - OM, 131, 26, 500, 'right');
      const cw = 290, rx = W - OM - oHalf(cw, 5); oCover(c, b, rx, 446, cw, 5); const tw = rx - oHalf(cw, 5) - OM - 40, ty = oRich(c, 'O *pódio* da leitura.', OM, 226, tw, 118, { title: true, maxLines: 3 });
      const t2 = oRich(c, `*${b.title}*`, OM, ty + 20, tw, 34, { maxLines: 3 }); oLine(c, b.author, OM, t2 + 30, tw, 28, 20, z => oSans(z), OC.muted);
      const base = 1560, gap = 18, sw = (OIN - gap * 2) / 3, HS = [0, 430, 330, 240], medal = ['', '#D9953B', '#8C8F96', '#B0713F'], order = d.podium.length === 3 ? [1, 0, 2] : d.podium.map((_, i) => i); // o 1º no meio, o 2º à esquerda; empate fica na mesma altura
      const x0 = W / 2 - (order.length * (sw + gap) - gap) / 2;
      order.forEach((k, col) => {
        const p = d.podium[k], x = x0 + col * (sw + gap), cx = x + sw / 2, top = base - HS[p.place], r = p.place === 1 ? 112 : 92;
        c.save(); oShadow(c, 34, 14, 'rgba(31,27,24,0.13)'); roundRect(c, x, top, sw, HS[p.place], 28, '#FFFDF9'); c.restore();
        oText(c, `${p.place}º`, cx, top + 124, oSerif(104), medal[p.place], 'center', -3); if (p.points) oText(c, plural(p.points, 'ponto', 'pontos'), cx, top + 182, oSans(27, 600), OC.muted, 'center');
        oLine(c, (p.name || 'Leitor do clube').trim().replace(/^(\S+)\s.*\s(\S+)$/, p.name ? '$1 $2' : '$&'), cx, top - 34, sw, 38, 26, z => oSerif(z), OC.ink, 'center'); face(p, k, cx, top - 96 - r, r, medal[p.place]);
      });
      oThread(c, () => base + 34, W); oRich(c, `*${plural(d.readers, 'participante', 'participantes')}* em *${plural(d.days, 'dia', 'dias')} de leitura.*`, W / 2, 1640, OIN, 36, { maxLines: 1, align: 'center' }); invite();
    } else {
      const T = TORRE_LIGHT, L = 64, R = W - L, sans = (z, w = 800) => `${w} ${z}px "Plus Jakarta Sans", sans-serif`, mono = z => `600 ${z}px "JetBrains Mono", monospace`;
      torreBg(c, T); oBrand(c, L, 68, T); person(R, 89, 26, 560, 'right'); oBrand(c, L, 1790, T); oText(c, 'retrobookapp.pages.dev', R, 1822, oMono(22), T.ink, 'right');
      const day = iso => [Number(iso.slice(8)), MONTHS_PT[Number(iso.slice(5, 7)) - 1].slice(0, 3).toLowerCase()], [d1, m1] = day(d.start), [d2, m2] = day(d.end);
      const tiles = [['quando lemos', d.start === d.end ? `${d1} ${m1}` : m1 === m2 && d.start.slice(0, 4) === d.end.slice(0, 4) ? `${d1} a ${d2} ${m1}` : `${d1} ${m1} a ${d2} ${m2}`], d.pages && ['juntos, lemos', oPages(d.pages)], d.done && ['quem concluiu', `${oNum(d.done)} de ${oNum(d.readers)}`], ['dias de leitura', plural(d.days, 'dia', 'dias')]].filter(Boolean);
      const g = 20, rows = Math.ceil(tiles.length / 2), lines = Math.ceil(crew.length / 7), y0 = 176, end = 1730, whoH = 304 + lines * 160 - 60;
      const cw = Math.min(500, (end - y0 - 44 - whoH - rows * (170 + g)) / 1.5), ch = cw * 1.5, ty = y0 + ch + 44, th = (end - whoH - ty) / rows - g; // a capa e as fichas dividem o que sobra
      oCover(c, b, L + oHalf(cw, 2), y0 + ch / 2, cw, -2); const tx = L + 2 * oHalf(cw, 2) + 44, tw = R - tx, by = y0 + ch - 8;
      oText(c, 'Lemos', tx, y0 + 72, sans(92), T.ink, 'left', -1); oText(c, 'juntos', tx, y0 + 172, sans(92), T.accent, 'left', -1);
      let y = by; if (d.rating) { drawStarRow(c, 5, tx, y, 46, T.starOff, T.starOff); c.save(); c.beginPath(); c.rect(tx, y - 60, (Math.floor(d.rating) * 1.15 + d.rating % 1) * 46, 80); c.clip(); drawStarRow(c, 5, tx, y, 46, T.star, T.star); c.restore(); oLine(c, `nota do clube: ${oNum(d.rating, 1)}`, tx, y - 62, tw, 25, 18, mono, T.muted); y -= 138; }
      if (b.author) { oLine(c, b.author, tx, y, tw, 27, 19, mono, T.muted); y -= 52; }
      let z = 50; const wide = () => { c.font = sans(z); return b.title.split(' ').some(w => c.measureText(w).width > tw) || getWrappedLines(c, b.title, tw, 99).length * z * 1.16 > y - y0 - 230; }; while (z > 26 && wide()) z -= 2;
      c.font = sans(z); const ls = getWrappedLines(c, b.title, tw, Math.max(1, Math.floor((y - y0 - 230) / (z * 1.16)))); ls.forEach((l, i) => oText(c, l, tx, y - (ls.length - 1 - i) * z * 1.16, sans(z), T.ink));
      const box = (x, by, w, h) => roundRect(c, x, by, w, h, 24, T.prof, T.rule, 2), hw = (R - L - g) / 2;
      tiles.forEach(([a, v], i) => { const full = i === tiles.length - 1 && !(i % 2), x = L + (i % 2) * (hw + g), yy = ty + Math.floor(i / 2) * (th + g), w = full ? R - L : hw; box(x, yy, w, th); oText(c, a, x + 32, yy + th / 2 - 23, mono(24), T.muted); oLine(c, v, x + 32, yy + th / 2 + 37, w - 64, 46, 28, k => sans(k), T.ink); });
      const gy = end - whoH; box(L, gy, R - L, whoH); oText(c, 'quem leu', L + 32, gy + 62, mono(24), T.muted);
      for (let i = 0; i < lines; i++) { const cy = gy + 142 + i * 160; row(crew.slice(i * 7, i * 7 + 7), i * 7, L + 32, R - 32, 46, () => cy, (p, x, step) => oLine(c, p.name.split(' ')[0], x, cy + 84, step - 10, 25, 17, k => sans(k, 600), T.ink, 'center')); }
      c.beginPath(); c.moveTo(L + 32, gy + whoH - 104); c.lineTo(R - 32, gy + whoH - 104); c.strokeStyle = T.rule; c.lineWidth = 2; c.stroke(); club(L + 32, gy + whoH - 52, 28, R - L - 150);
    }
    return new Promise((ok, no) => cv.toBlob(x => x ? ok(x) : no(new Error('png')), 'image/png'));
  };
  // Compartilhar uma saga (aba Minhas sagas do Perfil). Saga completa: o modelo de saga concluída com todas as capas.
  // Saga em andamento: o modelo Nossa Leitura do volume que está sendo lido (ou do último lido). Devolve o PNG 1080 × 1920.
  window.rbSagaStory = async ({ name, complete, books }) => {
    applyMemberSignature();
    await Promise.all([oSerif(40), oSerif(40, true), oSans(40), oSans(40, 600), oSans(40, 700), oSans(40, 800)].map(f => document.fonts?.load(f, 'Aç9★').catch(() => {})));
    if (state.signAvatarUrl && !state.signAvatar) state.signAvatar = await loadCorsImage(state.signAvatarUrl);
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d');
    const dateNum = t => { const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(t || ''); return m ? Number(m[3] + m[2] + m[1]) : 0; };
    // Saga completa: as capas dos lidos. Em andamento: todos os volumes na ordem, os que faltam apagados com cadeado e o atual marcado "Lendo".
    const now = books.find(x => x.status === 'reading'), mine = books.filter(x => !x.lock);
    if (books.length >= 2 && mine.length) {
      const bs = await Promise.all(books.map(async b => ({ title: b.title, author: b.author || '', lock: !!b.lock, now: !complete && b === now,
        pages: b.lock ? 0 : b === now && !complete ? Number(b.currentPage) || 0 : Number(b.pages) || 0, coverImg: await loadCorsImage(b.coverUrl) })));
      const starts = mine.map(b => b.start || b.date).filter(dateNum).sort((a, b) => dateNum(a) - dateNum(b)), ends = mine.filter(b => b.status === 'read').map(b => b.date).filter(dateNum).sort((a, b) => dateNum(a) - dateNum(b));
      const live = !complete && !!now, from = starts[0] || '', to = live ? getTodayFormatted() : ends[ends.length - 1] || '';
      const authors = [...new Set(books.map(b => b.author).filter(Boolean))];
      drawSagaOurs(c, { name, author: authors.length === 1 ? authors[0] : '', books: bs, pages: bs.reduce((a, b) => a + b.pages, 0), from, to, days: from && to ? computeDaysBetweenDates(from, to) : 0 });
    } else {
      const b = now || mine[0] || books[0];
      const reading = b.status === 'reading';
      const singleBook = { title: b.title, author: b.author || '', pages: Number(b.pages) || 0, currentPage: Number(b.currentPage) || 0, rating: Number(b.rating) || 0,
        readingState: reading ? 'reading' : 'finished', startDateFormatted: b.start || '', dateFormatted: reading ? '' : b.date || '', explicitGenre: b.genre || '',
        isbns: [], bookshelves: '', coverImg: await loadCorsImage(b.coverUrl) };
      drawSingleOurs(c, { singleBook }, true, true, true);
    }
    return new Promise(r => cv.toBlob(r, 'image/png'));
  };
  function triggerDesktopDownload(canvas, filename) {
    return new Promise((resolve, reject) => {
      const saveUrl = (url, shouldRevoke = false) => {
        const link = document.createElement('a');
        link.href = url; link.download = filename; link.rel = 'noopener'; link.style.display = 'none';
        document.body.appendChild(link); link.click();
        setTimeout(() => { if (link.parentNode) link.parentNode.removeChild(link); }, 1000);
        if (shouldRevoke) setTimeout(() => URL.revokeObjectURL(url), 45000);
        resolve();
      };
      try {
        if (canvas.toBlob) {
          canvas.toBlob((blob) => {
            try {
              if (blob) saveUrl(URL.createObjectURL(blob), true);
              else saveUrl(canvasToPngDataAndBlob(canvas).dataUrl, false);
            } catch (err) { reject(err); }
          }, 'image/png');
        } else {
          saveUrl(canvasToPngDataAndBlob(canvas).dataUrl, false);
        }
      } catch (err) { reject(err); }
    });
  }
  function openIosSaveModal(items) {
    iosSaveActiveUrls.forEach(u => { try { URL.revokeObjectURL(u); } catch (_) {} });
    iosSaveActiveUrls = [];
    iosSaveList.innerHTML = '';
    iosSaveHint.innerHTML = items.length > 1
      ? `No iPhone, toque em <strong>Compartilhar / Salvar nas Fotos</strong> em cada modelo desejado, ou pressione e segure a imagem e escolha <strong>Salvar em Fotos</strong>.`
      : `No iPhone, toque em <strong>Compartilhar / Salvar nas Fotos</strong> ou pressione e segure a imagem abaixo e escolha <strong>Salvar em Fotos</strong>.`;

    items.forEach((it) => {
      const blobUrl = URL.createObjectURL(it.blob);
      iosSaveActiveUrls.push(blobUrl);

      const card = document.createElement('div'); card.className = 'ios-save-item';
      const img = document.createElement('img'); img.src = it.dataUrl; img.alt = it.filename;
      const actions = document.createElement('div'); actions.className = 'ios-save-item-actions';

      const shareBtn = document.createElement('button');
      shareBtn.type = 'button'; shareBtn.className = 'btn btn-primary btn-sm';
      shareBtn.textContent = 'Compartilhar / Salvar nas Fotos';
      shareBtn.addEventListener('click', async () => {
        try {
          const file = new File([it.blob], it.filename, { type: 'image/png' });
          if (navigator.share && (!navigator.canShare || navigator.canShare({ files: [file] }))) {
            await navigator.share({ files: [file], title: it.filename }); return;
          }
        } catch (err) { if (err && err.name === 'AbortError') return; }
        triggerBlobDownload(it.blob, it.filename);
      });

      const dlLink = document.createElement('a');
      dlLink.className = 'btn btn-ghost btn-sm'; dlLink.href = blobUrl; dlLink.download = it.filename; dlLink.textContent = 'Salvar em Arquivos';

      actions.appendChild(shareBtn); actions.appendChild(dlLink);
      card.appendChild(img); card.appendChild(actions); iosSaveList.appendChild(card);
    });

    iosSaveModal.classList.remove('hidden'); scheduleScrollSync();
  }

  const coverBlocked = () => window.rbPopup({ title: 'Não foi possível baixar a imagem', text: 'Uma das capas está bloqueada pelo site de origem. Troque a capa ou envie uma foto dela.' });
  const exportName = tpl => `RetroBook-${state.occasion === 'ours' ? 'retrospectiva' : state.occasion}-${tpl.id}${isStickerMode() ? '-adesivo-3x1' : ''}.png`;
  // Aviso depois de salvar. Quem cancelou não vê nada, e a falha já tem a própria mensagem.
  function announceSaved(result, n = 1) {
    if (result === 'saved') window.rbToast?.(n > 1 ? `${n} imagens prontas! Se o navegador perguntar, permita vários downloads.` : 'Imagem pronta! Confira nos seus downloads.');
    if (result === 'shared') window.rbToast?.(n > 1 ? 'Pronto! Imagens salvas ou enviadas.' : 'Pronto! Imagem salva ou enviada.');
  }
  downloadCurrentBtn.addEventListener('click', async () => {
    const filename = exportName(getActiveTemplatesList()[state.activeIndex]), busyLabel = () => { downloadCurrentLabel.textContent = 'Gerando imagem...'; };
    downloadCurrentBtn.disabled = true; downloadCurrentBtn.setAttribute('aria-busy', 'true'); busyLabel();
    try {
      if (!isIOS) await sleep(40); // deixa o aviso aparecer; no iPhone a espera poderia bloquear o Compartilhar
      renderMainStory(); busyLabel(); // renderMainStory repõe o nome do botão

      if (isDesktopBrowser) {
        try { await triggerDesktopDownload(storyCanvas, filename); announceSaved('saved'); }
        catch (e) { coverBlocked(); }
        return;
      }

      let exported;
      try { exported = canvasToPngDataAndBlob(storyCanvas); }
      catch (e) { coverBlocked(); return; }

      if (isIOS) {
        try {
          const file = new File([exported.blob], filename, { type: 'image/png' });
          if (navigator.share && (!navigator.canShare || navigator.canShare({ files: [file] }))) {
            await navigator.share({ files: [file], title: filename }); announceSaved('shared');
            return;
          }
        } catch (err) { if (err && err.name === 'AbortError') return; }
        openIosSaveModal([{ filename, ...exported }]); return;
      }
      announceSaved(await saveFiles([{ filename, ...exported }]));
    } finally {
      syncCanvasFormatUI(); downloadCurrentBtn.disabled = false; downloadCurrentBtn.removeAttribute('aria-busy');
    }
  });

  downloadAllBtn.addEventListener('click', async () => {
    const list = getActiveTemplatesList(), items = [];
    let result = 'saved';
    showBusyModal('Gerando suas imagens...', `Imagem 1 de ${list.length}`, 4);
    try {
      for (let i = 0; i < list.length; i++) {
        updateBusyModal(`Imagem ${i + 1} de ${list.length}`, (i + 1) / list.length * 100);
        await sleep(isDesktopBrowser && i ? 500 : 40);
        renderTemplateByOccasion(mainCtx, state.occasion, i, state.stats);
        const filename = exportName(list[i]);
        if (isDesktopBrowser) await triggerDesktopDownload(storyCanvas, filename);
        else { const { dataUrl, blob } = canvasToPngDataAndBlob(storyCanvas); items.push(isIOS ? { filename, dataUrl, blob } : { filename, blob }); }
      }
    } catch (e) { result = 'failed'; coverBlocked(); }
    renderMainStory();
    try {
      if (!isDesktopBrowser && !isIOS && items.length) {
        updateBusyModal('Preparando para salvar...', 100);
        const r = await saveFiles(items); if (result === 'saved') result = r;
      }
    } finally { hideBusyModal(); }

    if (isIOS) { if (items.length) openIosSaveModal(items); return; }
    announceSaved(result, list.length);
  });

  runSplashIntro();
  if (startView() === 'home') ensureLandingDemos();
  // Abre a página do link; sem página no link, quem já entrou na conta vê o Feed e visitantes, a página inicial.
  switchAppView(viewInUrl(), { instant: true, keepScroll: true });
  scheduleScrollSync();
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      renderIntroFanCanvases(); renderHomeStickerCanvases(); renderRealShowcaseCanvases();
      if (state.stats) { renderAllThumbnails(); renderMainStory(); }
    });
  }
})();
