'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const {
  ErroEntrada, validar, normalizar, mod10, mod11Bancario, mod11Arrecadacao, fatorParaData,
} = require('../boleto.js');

const BOLETO = path.join(__dirname, '..', 'boleto.js');
const run = (args) => spawnSync(process.execPath, [BOLETO, ...args], { encoding: 'utf8' });

// Exemplos da seção 4.6
const A = '00191234546789012345767890123457515000000012345';
const A_FMT = '00191.23454 67890.123457 67890.123457 5 15000000012345';
const B = '34199876504321001234056789135797610000000000000';
const C = '34199876504321001234056789135797300000000000000';
const D = '816900000018234598765431210987654329109876543215';
const E = '818400000052000011223340455667788991001122334459';
const F = '827200000004000013579131579246802469801111111119';
const G = A.slice(0, 20) + '8' + A.slice(21); // DV2 7 -> 8
const H = A.slice(0, 32) + '6' + A.slice(33); // DV geral 5 -> 6
const I = D.slice(0, 23) + '2' + D.slice(24); // DV do bloco 2 1 -> 2
const CA18 = D.slice(0, 3) + '0' + D.slice(4); // posição 4: 9 -> 0

test('CA-01: exemplo A na CLI', () => {
  const r = run([A]);
  assert.equal(r.status, 0);
  assert.equal(r.stdout,
    'Tipo: boleto bancário\nSituação: válido\nBanco: 001\nValor: R$ 123,45\nVencimento: 2026-07-07\n');
});

test('CA-02: exemplo A com pontos e espaços produz a mesma saída', () => {
  const r1 = run([A]);
  const r2 = run([A_FMT]);
  assert.equal(r2.status, 0);
  assert.equal(r2.stdout, r1.stdout);
});

test('CA-03: exemplo B', () => {
  const r = run([B]);
  assert.equal(r.status, 0);
  assert.match(r.stdout, /Banco: 341/);
  assert.match(r.stdout, /Valor: não informado/);
  assert.match(r.stdout, /Vencimento: 2025-02-22/);
});

test('CA-04: exemplo C', () => {
  const r = run([C]);
  assert.equal(r.status, 0);
  assert.match(r.stdout, /Valor: não informado/);
  assert.match(r.stdout, /Vencimento: não informado/);
});

test('CA-05: exemplo G (DV do campo 2)', () => {
  const r = run([G]);
  assert.equal(r.status, 1);
  assert.match(r.stdout, /Situação: inválido/);
  assert.match(r.stdout, /Falha: DV do campo 2 \(esperado 7, obtido 8\)/);
});

test('CA-06: exemplo H (DV geral)', () => {
  const r = run([H]);
  assert.equal(r.status, 1);
  assert.match(r.stdout, /Falha: DV geral \(esperado 5, obtido 6\)/);
});

test('CA-07: exemplo D (identificador 6)', () => {
  const r = run([D]);
  assert.equal(r.status, 0);
  assert.match(r.stdout, /Tipo: arrecadação\/concessionária/);
  assert.match(r.stdout, /Segmento: 1/);
  assert.match(r.stdout, /Identificador de valor: 6 \(módulo 10\)/);
  assert.match(r.stdout, /Valor: R\$ 123,45/);
});

test('CA-08: exemplo E (identificador 8)', () => {
  const r = run([E]);
  assert.equal(r.status, 0);
  assert.match(r.stdout, /Identificador de valor: 8 \(módulo 11\)/);
  assert.match(r.stdout, /Valor: R\$ 500,00/);
});

test('CA-09: exemplo F (identificador 7, sem valor)', () => {
  const r = run([F]);
  assert.equal(r.status, 0);
  assert.match(r.stdout, /Identificador de valor: 7 \(módulo 10\)/);
  assert.match(r.stdout, /Valor: não informado/);
});

test('CA-10: exemplo I (DV do bloco 2)', () => {
  const r = run([I]);
  assert.equal(r.status, 1);
  assert.match(r.stdout, /Falha: DV do bloco 2 \(esperado 1, obtido 2\)/);
});

test('CA-11: entradas malformadas saem com código 2', () => {
  const casos = [
    [],
    ['a', 'b'],
    [''],
    ['abc'],
    [A.slice(0, 5) + '-' + A.slice(5)],
    [A.slice(0, 46)],
    [A.slice(0, 44)],
    ['7' + D.slice(1)],
    ['810' + '0'.repeat(45)],
  ];
  for (const args of casos) {
    const r = run(args);
    assert.equal(r.status, 2, `args: ${JSON.stringify(args)}`);
    assert.equal(r.stdout, '');
    assert.match(r.stderr, /Erro: entrada malformada: /);
    assert.match(r.stderr, /Uso: node boleto\.js <linha>/);
  }
});

test('CA-11 (identificador 0 a 5 e campo com letras)', () => {
  assert.throws(() => validar('810' + '0'.repeat(45)), ErroEntrada);
  assert.throws(() => validar('abc'), ErroEntrada);
});

test('CA-12: funções de cálculo', () => {
  assert.equal(mod10('001912345'), 4);
  assert.equal(mod11Bancario(A.slice(0, 3) + '9' + '1500' + '0000012345' + '1234567890' + '1234567890' + '12345'), 5);
  assert.equal(mod11Arrecadacao('0'.repeat(43)), 0);
  assert.equal(mod11Arrecadacao('1'), 9); // soma 2, r 2, DV 11-2
  assert.equal(mod10('0'), 0);
  assert.equal(mod11Bancario('0'.repeat(43)), 1);
  assert.equal(normalizar(' 00.19 1\t2\n3 '), '0019123');
});

test('CA-13: fatorParaData', () => {
  assert.equal(fatorParaData(0), null);
  assert.equal(fatorParaData(1), null);
  assert.equal(fatorParaData(999), null);
  assert.equal(fatorParaData(1000), '2025-02-22');
  assert.equal(fatorParaData(1500), '2026-07-07');
});

test('CA-14: validar lança ErroEntrada para malformadas e não lança para A a I', () => {
  for (const l of [D, E, F, A, B, C, G, H, I]) {
    assert.doesNotThrow(() => validar(l));
  }
  assert.throws(() => validar('abc'), ErroEntrada);
  assert.throws(() => validar(A.slice(0, 44)), ErroEntrada);
});

test('validar retorna a estrutura {tipo, valido, falha, dados}', () => {
  const r = validar(A);
  assert.equal(r.tipo, 'bancario');
  assert.equal(r.valido, true);
  assert.equal(r.falha, null);
  assert.deepEqual(r.dados, { banco: '001', valor: 123.45, vencimento: '2026-07-07' });

  const g = validar(G);
  assert.equal(g.valido, false);
  assert.deepEqual(g.falha, { verificacao: 'campo2', esperado: 7, obtido: 8 });
  assert.equal(g.dados, null);
});

test('CA-18: bloco 1 e DV geral inválidos juntos reporta só o bloco 1', () => {
  const r = run([CA18]);
  assert.equal(r.status, 1);
  assert.equal(r.stdout,
    'Tipo: arrecadação/concessionária\nSituação: inválido\nFalha: DV do bloco 1 (esperado 7, obtido 8)\n');
});

test('CA-17: exemplo D, código de barras e valor', () => {
  const r = validar(D);
  assert.equal(r.dados.segmento, '1');
  assert.equal(r.dados.identificadorValor, '6');
  assert.equal(r.dados.valor, 123.45);
});

test('CA-15/CA-16: package.json sem dependências', () => {
  const pkg = require('../package.json');
  assert.equal(pkg.dependencies, undefined);
  assert.equal(pkg.devDependencies, undefined);
});
