#!/usr/bin/env node
'use strict';

// Validador de linha digitável de boleto (bancário e arrecadação/concessionária).
// Sem dependências externas. Requer Node 18 ou superior.

const BASE_FATOR_1000_UTC = Date.UTC(2025, 1, 22); // fator 1000 = 22/02/2025
const DIA_MS = 24 * 60 * 60 * 1000;

class ErroEntrada extends Error {
  constructor(motivo) {
    super(motivo);
    this.name = 'ErroEntrada';
  }
}

function normalizar(entrada) {
  return String(entrada ?? '').replace(/\./g, '').replace(/\s/g, '');
}

function somaPesos2a9(digitos) {
  let soma = 0;
  let peso = 2;
  for (let i = digitos.length - 1; i >= 0; i--) {
    soma += Number(digitos[i]) * peso;
    peso = peso === 9 ? 2 : peso + 1;
  }
  return soma;
}

// Módulo 10: pesos 2 e 1 da direita para a esquerda; produtos de dois dígitos somam seus dígitos.
function mod10(digitos) {
  let soma = 0;
  let peso = 2;
  for (let i = digitos.length - 1; i >= 0; i--) {
    const p = Number(digitos[i]) * peso;
    soma += p > 9 ? p - 9 : p;
    peso = peso === 2 ? 1 : 2;
  }
  const resto = soma % 10;
  return resto === 0 ? 0 : 10 - resto;
}

// Módulo 11 bancário: r = 11 - (soma mod 11); r 10 ou 11 vira 1.
function mod11Bancario(digitos) {
  const r = 11 - (somaPesos2a9(digitos) % 11);
  return r >= 10 ? 1 : r;
}

// Módulo 11 de arrecadação: r = soma mod 11; r 0 ou 1 vira 0; senão 11 - r.
function mod11Arrecadacao(digitos) {
  const r = somaPesos2a9(digitos) % 11;
  return r <= 1 ? 0 : 11 - r;
}

function dvArrecadacao(digitos, identificador) {
  return identificador === '8' || identificador === '9'
    ? mod11Arrecadacao(digitos)
    : mod10(digitos);
}

function fatorParaData(fator) {
  const f = Number(fator);
  if (!Number.isInteger(f) || f < 1000) return null;
  return new Date(BASE_FATOR_1000_UTC + (f - 1000) * DIA_MS).toISOString().slice(0, 10);
}

function valorDe(centavos) {
  const c = Number(centavos);
  return c === 0 ? null : c / 100;
}

function montarResultado(tipo, verificacoes, extrairDados) {
  for (const [verificacao, esperado, obtido] of verificacoes) {
    if (esperado !== obtido) {
      return { tipo, valido: false, falha: { verificacao, esperado, obtido }, dados: null };
    }
  }
  return { tipo, valido: true, falha: null, dados: extrairDados() };
}

function validarBancario(n) {
  const banco = n.slice(0, 3);
  const moeda = n[3];
  const livre = n.slice(4, 9) + n.slice(10, 20) + n.slice(21, 31);
  const fator = n.slice(33, 37);
  const valorStr = n.slice(37, 47);

  const verificacoes = [
    ['campo1', mod10(n.slice(0, 9)), Number(n[9])],
    ['campo2', mod10(n.slice(10, 20)), Number(n[20])],
    ['campo3', mod10(n.slice(21, 31)), Number(n[31])],
    ['geral', mod11Bancario(banco + moeda + fator + valorStr + livre), Number(n[32])],
  ];

  return montarResultado('bancario', verificacoes, () => ({
    banco,
    valor: valorDe(valorStr),
    vencimento: fatorParaData(fator),
  }));
}

function validarArrecadacao(n) {
  const identificador = n[2];
  if (!'6789'.includes(identificador)) {
    throw new ErroEntrada(`identificador de valor ${identificador} nao suportado`);
  }

  const blocos = [0, 1, 2, 3].map((k) => ({
    dados: n.slice(12 * k, 12 * k + 11),
    dv: Number(n[12 * k + 11]),
  }));
  const codigoBarras = blocos.map((b) => b.dados).join('');

  const verificacoes = blocos.map((b, k) => [
    `bloco${k + 1}`,
    dvArrecadacao(b.dados, identificador),
    b.dv,
  ]);
  const semDvGeral = codigoBarras.slice(0, 3) + codigoBarras.slice(4);
  verificacoes.push(['geral', dvArrecadacao(semDvGeral, identificador), Number(codigoBarras[3])]);

  return montarResultado('arrecadacao', verificacoes, () => ({
    segmento: codigoBarras[1],
    identificadorValor: identificador,
    metodo: identificador === '8' || identificador === '9' ? 'modulo11' : 'modulo10',
    valor: identificador === '6' || identificador === '8' ? valorDe(codigoBarras.slice(4, 15)) : null,
  }));
}

function validar(linha) {
  const n = normalizar(linha);
  if (n.length === 0) throw new ErroEntrada('linha vazia');
  if (!/^[0-9]+$/.test(n)) throw new ErroEntrada('caracteres nao numericos na linha');
  if (n.length === 47) return validarBancario(n);
  if (n.length === 48) {
    if (n[0] !== '8') throw new ErroEntrada('linha de 48 digitos deve comecar com 8');
    return validarArrecadacao(n);
  }
  throw new ErroEntrada(`tamanho ${n.length} digitos nao suportado (esperado 47 ou 48)`);
}

function nomeVerificacao(v) {
  if (v === 'geral') return 'DV geral';
  if (v.startsWith('campo')) return `DV do campo ${v.slice(5)}`;
  return `DV do bloco ${v.slice(5)}`;
}

function formatarValor(v) {
  return `R$ ${v.toFixed(2).replace('.', ',')}`;
}

function formatar(res) {
  const bancario = res.tipo === 'bancario';
  const linhas = [
    `Tipo: ${bancario ? 'boleto bancário' : 'arrecadação/concessionária'}`,
  ];
  if (!res.valido) {
    const f = res.falha;
    linhas.push('Situação: inválido');
    linhas.push(`Falha: ${nomeVerificacao(f.verificacao)} (esperado ${f.esperado}, obtido ${f.obtido})`);
    return linhas;
  }
  const d = res.dados;
  linhas.push('Situação: válido');
  if (bancario) {
    linhas.push(`Banco: ${d.banco}`);
  } else {
    const desc = d.metodo === 'modulo10' ? 'módulo 10' : 'módulo 11';
    linhas.push(`Segmento: ${d.segmento}`);
    linhas.push(`Identificador de valor: ${d.identificadorValor} (${desc})`);
  }
  linhas.push(`Valor: ${d.valor === null ? 'não informado' : formatarValor(d.valor)}`);
  if (bancario) {
    linhas.push(`Vencimento: ${d.vencimento ?? 'não informado'}`);
  }
  return linhas;
}

function malformada(motivo) {
  process.stderr.write(`Erro: entrada malformada: ${motivo}\nUso: node boleto.js <linha>\n`);
  return 2;
}

function main(argv) {
  if (argv.length !== 1) {
    return malformada(`número de argumentos inválido (${argv.length}); esperado 1`);
  }
  let res;
  try {
    res = validar(argv[0]);
  } catch (e) {
    if (e instanceof ErroEntrada) return malformada(e.message);
    throw e;
  }
  process.stdout.write(formatar(res).join('\n') + '\n');
  return res.valido ? 0 : 1;
}

if (require.main === module) {
  process.exitCode = main(process.argv.slice(2));
}

module.exports = {
  ErroEntrada,
  validar,
  normalizar,
  mod10,
  mod11Bancario,
  mod11Arrecadacao,
  fatorParaData,
};
