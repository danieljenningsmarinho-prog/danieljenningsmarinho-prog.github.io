// Catálogo Gift Momentos: dados tirados do catálogo em PDF.
// Para mudar um produto, edite aqui. "medidas": linhas [tamanho, A, B, C?].
window.GIFT_CATEGORIAS = [
  { id: 'femininas', nome: 'Femininas', desc: 'Modelagem feminina, em algodão, com acabamento estonado ou liso.' },
  { id: 'camisetas', nome: 'Camisetas', desc: 'As básicas que vestem tudo: equipes, eventos, marcas e o dia a dia.' },
  { id: 'oversized', nome: 'Oversized', desc: 'Caimento amplo e gola mais larga, do algodão ao suedine.' },
  { id: 'regata-plus', nome: 'Regata e Plus Size', desc: 'Mais opções de modelagem, do P ao G3.' },
  { id: 'esportiva', nome: 'Linha esportiva', desc: 'Dry fit, tactel e peças pensadas para movimento.' },
  { id: 'infantil', nome: 'Infantil', desc: 'Do 2 ao 14, para a turma toda combinar.' }
];

const MED_FEM = [['P',60,46,13],['M',62,49,14],['G',64,52,15],['GG',66,53,16]];
const MED_OVER = [['P',71,52,24],['M',73,55,25],['G',75,58,26],['GG',77,61,27]];
const MED_INF = [['2',43,32,11],['4',46,34,'11,5'],['6',49,36,12],['8',52,38,'12,5'],['10',55,40,13],['12',58,42,'13,5'],['14',61,44,14]];
const LEG_ABC = 'A: comprimento · B: largura · C: manga';

window.GIFT_PRODUTOS = [
  { id: 'feminina-estonada', cat: 'femininas', nome: 'Camiseta Feminina Estonada', tecido: '100% algodão · fio 30.1',
    specs: [['190','Gramatura'],['Canelada, 1,5 cm','Gola'],['P ao GG','Tamanhos']], selos: ['Reforço de ombro a ombro','Zero encolhimento'],
    cores: ['Azul','Roxo','Rosa','Chumbo'], tamanhos: ['P','M','G','GG'], medidas: MED_FEM, legenda: LEG_ABC },
  { id: 'feminina', cat: 'femininas', nome: 'Camiseta Feminina', tecido: '100% algodão · fio 30.1',
    specs: [['160','Gramatura'],['Ribana, 1,5 cm','Gola'],['P ao GG','Tamanhos']], selos: ['Reforço de ombro a ombro'],
    cores: ['Preto','Branco','Mescla','Marinho','Chiclete','Off White','Areia','Royal','Verde Bandeira','Amarelo Canário','Rosa Pink','Marrom'],
    tamanhos: ['P','M','G','GG'], medidas: MED_FEM, legenda: LEG_ABC },
  { id: 'estonada', cat: 'camisetas', nome: 'Camiseta Estonada', tecido: '100% algodão · fio 30.1',
    specs: [['190','Gramatura'],['Canelada, 1,5 cm','Gola'],['P ao GG','Tamanhos']], selos: ['Reforço de ombro a ombro','Zero encolhimento'],
    cores: ['Laranja','Bege','Verde','Cinza','Chumbo','Marrom','Royal','Terracota','Preto Reativo','Off White','Branco','Azul'],
    tamanhos: ['P','M','G','GG'], medidas: null },
  { id: 'comfort', cat: 'camisetas', nome: 'Camiseta Comfort', tecido: '100% algodão · fio 30.1', destaque: 'Mais cores',
    specs: [['160','Gramatura'],['Ribana, 1,5 cm','Gola'],['P ao GG','Tamanhos']], selos: ['Reforço de ombro a ombro'],
    cores: ['Branco','Mescla','Off White','Chumbo','Marinho','Vermelha','Areia','Azul Turquesa','Laranja','Chiclete','Marrom','Amarelo Canário','Coral','Azul Claro','Roxo','Bordô','Amarelo Claro','Verde Água','Militar','Verde Bandeira','Royal','Preta'],
    obs: 'Chumbo: disponível no tamanho M.', tamanhos: ['P','M','G','GG'], medidas: null },
  { id: 'premium', cat: 'camisetas', nome: 'Camiseta Premium', tecido: '100% algodão · fio 30.1',
    specs: [['160','Gramatura'],['Ribana, 1,5 cm','Gola'],['P ao GG','Tamanhos']], selos: ['Reforço de ombro a ombro'],
    cores: ['Bordô','Mostarda','Branco','Off White','Marrom','Marinho','Vermelha','Preto'],
    tamanhos: ['P','M','G','GG'], medidas: [['P',65,50,16],['M',68,52,18],['G',70,56,18],['GG',72,58,19]], legenda: LEG_ABC },
  { id: 'oversize', cat: 'oversized', nome: 'Camiseta Oversize', tecido: '100% algodão · fio 30.1',
    specs: [['190','Gramatura'],['Canelada, 2,5 cm','Gola'],['P ao GG','Tamanhos']], selos: ['Reforço de ombro a ombro','Zero encolhimento'],
    cores: ['Branco','Militar','Marrom','Roxo','Off White','Marinho','Preto'], tamanhos: ['P','M','G','GG'], medidas: MED_OVER, legenda: LEG_ABC },
  { id: 'oversized-estonada', cat: 'oversized', nome: 'Camiseta Oversized Estonada', tecido: '100% algodão · fio 30.1',
    specs: [['190','Gramatura'],['Canelada, 2,5 cm','Gola'],['P ao GG','Tamanhos']], selos: ['Reforço de ombro a ombro','Zero encolhimento'],
    cores: ['Bege','Verde','Azul','Chumbo'], tamanhos: ['P','M','G','GG'], medidas: MED_OVER, legenda: LEG_ABC },
  { id: 'oversized-suedine', cat: 'oversized', nome: 'Camiseta Oversized Suedine', tecido: '50/50 PA · Premium 30.1',
    specs: [['250','Gramatura'],['Canelada, 3 cm','Gola'],['P ao GG','Tamanhos']], selos: ['Reforço de ombro a ombro','Zero encolhimento'],
    cores: ['Branco','Verde','Off White','Preto','Marinho','Marrom'], tamanhos: ['P','M','G','GG'], medidas: MED_OVER, legenda: LEG_ABC },
  { id: 'oversized-texturizada', cat: 'oversized', nome: 'Camiseta Oversized Texturizada', tecido: 'Em breve, novas cores', destaque: 'Novidade',
    specs: [['250','Gramatura'],['Canelada, 3 cm','Gola'],['P ao GG','Tamanhos']], selos: ['Reforço de ombro a ombro'],
    cores: ['Preto'], tamanhos: ['P','M','G','GG'], medidas: MED_OVER, legenda: LEG_ABC },
  { id: 'regata', cat: 'regata-plus', nome: 'Regata', tecido: '100% algodão · fio 30.1',
    specs: [['160','Gramatura'],['P ao GG','Tamanhos']], selos: [],
    cores: ['Mescla','Areia','Branco','Marinho','Preto'], tamanhos: ['P','M','G','GG'],
    medidas: [['P',65,53],['M',67,55],['G',69,57],['GG',71,59]], legenda: 'A: comprimento · B: largura' },
  { id: 'plus-size', cat: 'regata-plus', nome: 'Camiseta Plus Size', tecido: '100% algodão · fio 30.1',
    specs: [['160','Gramatura'],['Ribana, 1,5 cm','Gola'],['G1 ao G3','Tamanhos']], selos: ['Reforço de ombro a ombro'],
    cores: ['Mescla','Marrom','Marinho','Off White','Militar','Branco','Vermelha','Amarelo Canário','Royal','Verde Bandeira','Preta'],
    tamanhos: ['G1','G2','G3'], medidas: [['G1',75,59,22],['G2',77,62,23],['G3',79,65,24]], legenda: LEG_ABC },
  { id: 'dry-fit', cat: 'esportiva', nome: 'Camiseta Dry Fit', tecido: '100% poliéster',
    specs: [['100% poliéster','Tecido'],['P ao GG','Tamanhos']], selos: [],
    cores: ['Branco','Marinho','Cinza','Preto'], tamanhos: ['P','M','G','GG'],
    medidas: [['P',67,48,20],['M',68,52,20],['G',71,55,20],['GG',73,57,22]], legenda: LEG_ABC },
  { id: 'corta-vento', cat: 'esportiva', nome: 'Corta Vento Impermeável', tecido: 'Com capuz · tactel',
    specs: [['Tactel','Tecido'],['Sim','Capuz'],['P ao GG','Tamanhos']], selos: ['Fechamento com zíper','Punho com elástico'],
    cores: ['Preto'], tamanhos: ['P','M','G','GG'],
    medidas: [['P',72,56,64],['M',73,57,65],['G',75,59,66],['GG',77,62,67]], legenda: LEG_ABC },
  { id: 'bermuda-dry', cat: 'esportiva', nome: 'Bermuda Dry 2 em 1', tecido: 'Conforto e desempenho',
    specs: [['Dry fit','Tecido'],['P ao GG','Tamanhos']], selos: ['Bolso para celular','Suporte para toalha','Short + compressão'],
    cores: ['Branco','Marinho','Cinza','Preto'], tamanhos: ['P','M','G','GG'],
    medidas: [['P',41,30],['M',42,32],['G',44,33],['GG',45,34]], legenda: 'A: comprimento · B: largura da coxa' },
  { id: 'calca-ultra-comfort', cat: 'esportiva', nome: 'Calça Ultra Comfort', tecido: 'Tactel com elastano · leveza e flexibilidade',
    specs: [['Tactel com elastano','Tecido'],['P ao GG','Tamanhos']], selos: ['Bolso com zíper','Punho com elástico','Secagem rápida'],
    cores: ['Preto'], tamanhos: ['P','M','G','GG'],
    medidas: [['P',53,97],['M',54,99],['G',57,101],['GG',58,103]], legenda: 'A: medida horizontal na cintura · B: comprimento' },
  { id: 'infantil-basica', cat: 'infantil', nome: 'Camiseta Básica Infantil', tecido: '100% algodão',
    specs: [['100% algodão','Tecido'],['2 ao 14','Tamanhos']], selos: [],
    cores: ['Branco','Off White','Preto','Vermelho','Chiclete','Areia','Verde Bandeira','Amarelo Canário','Royal','Mescla','Marrom','Marinho'],
    tamanhos: ['2','4','6','8','10','12','14'], medidas: MED_INF, legenda: LEG_ABC },
  { id: 'infantil-estonada', cat: 'infantil', nome: 'Camiseta Infantil Estonada', tecido: '100% algodão · fio 30.1',
    specs: [['190','Gramatura'],['Canelada, 1,5 cm','Gola'],['2 ao 14','Tamanhos']], selos: ['Reforço de ombro a ombro','Zero encolhimento'],
    cores: ['Bege','Azul','Verde','Chumbo'], tamanhos: ['2','4','6','8','10','12','14'], medidas: MED_INF, legenda: LEG_ABC }
];

// Tons aproximados para as bolinhas de cor.
window.GIFT_CORES = {
  'Preto':'#111','Preta':'#111','Preto Reativo':'#1c1c1e','Branco':'#fff','Off White':'#f3efe4','Mescla':'#b9bcc0','Cinza':'#8d9094',
  'Chumbo':'#45474b','Marinho':'#1d2747','Royal':'#2148b8','Azul':'#6e9fc9','Azul Claro':'#9ccbee','Azul Turquesa':'#2bb5c4',
  'Verde':'#6f8a5b','Verde Bandeira':'#0f8a3c','Verde Água':'#8fd8c4','Militar':'#4b5233','Amarelo Canário':'#ffd60a',
  'Amarelo Claro':'#fff1a1','Mostarda':'#c99a1f','Laranja':'#f2711c','Coral':'#ff7f6b','Terracota':'#b65a3c','Vermelha':'#c8102e',
  'Vermelho':'#c8102e','Bordô':'#6d1a2b','Marrom':'#5b3424','Areia':'#d8c7a5','Bege':'#cdb99a','Chiclete':'#f57eb6',
  'Rosa':'#e95ba6','Rosa Pink':'#ff2f8e','Roxo':'#8a4cc2'
};
