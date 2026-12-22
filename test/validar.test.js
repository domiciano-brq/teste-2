'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { validarDocumento, validarCPF, validarCNPJ } = require('../validar.js');

const RAIZ = path.join(__dirname, '..');

function cli(...args) {
  return spawnSync(process.execPath, ['validar.js', ...args], { cwd: RAIZ, encoding: 'utf8' });
}

function assertSaida(r, { stdout, stderr, code }) {
  assert.equal(r.stdout, stdout);
  if (stderr instanceof RegExp) assert.match(r.stderr, stderr);
  else assert.equal(r.stderr, stderr);
  assert.equal(r.status, code);
}

const MALFORMADO = /^Erro: /;

test('CA-01: CPF com máscara válido', () => {
  assertSaida(cli('529.982.247-25'), { stdout: 'CPF: válido\n', stderr: '', code: 0 });
});

test('CA-02: CPF sem máscara válido', () => {
  assertSaida(cli('52998224725'), { stdout: 'CPF: válido\n', stderr: '', code: 0 });
});

test('CA-03: CPF com DV errado é inválido', () => {
  assertSaida(cli('529.982.247-26'), { stdout: 'CPF: inválido\n', stderr: '', code: 1 });
});

test('CA-04: CNPJ com máscara válido', () => {
  assertSaida(cli('11.222.333/0001-81'), { stdout: 'CNPJ: válido\n', stderr: '', code: 0 });
});

test('CA-05: CNPJ sem máscara válido', () => {
  assertSaida(cli('11222333000181'), { stdout: 'CNPJ: válido\n', stderr: '', code: 0 });
});

test('CA-06: CNPJ com DV errado é inválido', () => {
  assertSaida(cli('11.222.333/0001-82'), { stdout: 'CNPJ: inválido\n', stderr: '', code: 1 });
});

test('CA-07: CPF com dígitos repetidos é inválido mesmo passando nos DVs', () => {
  assertSaida(cli('111.111.111-11'), { stdout: 'CPF: inválido\n', stderr: '', code: 1 });
});

test('CA-08: CNPJ com todos os dígitos zero é inválido', () => {
  assertSaida(cli('00000000000000'), { stdout: 'CNPJ: inválido\n', stderr: '', code: 1 });
});

test('CA-09: máscara incompleta é malformada', () => {
  assertSaida(cli('529.98224725'), { stdout: '', stderr: MALFORMADO, code: 1 });
});

test('CA-10: quantidade errada de dígitos é malformada', () => {
  assertSaida(cli('1234567890'), { stdout: '', stderr: MALFORMADO, code: 1 });
});

test('CA-11: letra no documento é malformada', () => {
  assertSaida(cli('529.982.247-2A'), { stdout: '', stderr: MALFORMADO, code: 1 });
});

test('CA-12: argumento vazio é malformado', () => {
  assertSaida(cli(''), { stdout: '', stderr: MALFORMADO, code: 1 });
});

test('CA-13: sem argumento mostra uso', () => {
  assertSaida(cli(), { stdout: '', stderr: 'Uso: node validar.js <documento>\n', code: 1 });
});

test('CA-14: dois argumentos mostram uso', () => {
  assertSaida(cli('529.982.247-25', '11.222.333/0001-81'), {
    stdout: '',
    stderr: 'Uso: node validar.js <documento>\n',
    code: 1,
  });
});

test('CA-15: espaços nas bordas são removidos antes da análise', () => {
  assertSaida(cli(' 52998224725 '), { stdout: 'CPF: válido\n', stderr: '', code: 0 });
});

test('CA-16: 1º DV do CNPJ igual a 0 pelo ramo r < 2', () => {
  assertSaida(cli('11.100.000/0000-07'), { stdout: 'CNPJ: válido\n', stderr: '', code: 0 });
});

test('CA-17: 1º DV do CPF igual a 0 pelo ramo r = 10', () => {
  assertSaida(cli('100.000.001-08'), { stdout: 'CPF: válido\n', stderr: '', code: 0 });
});

test('CA-18: validarDocumento retorna status e tipo', () => {
  assert.deepEqual(validarDocumento('52998224725'), { status: 'valido', tipo: 'CPF' });
  assert.deepEqual(validarDocumento('abc'), { status: 'malformado', tipo: null });
});

test('CA-19: sequências repetidas são rejeitadas por validarCPF e validarCNPJ', () => {
  assert.equal(validarCPF('11111111111'), false);
  assert.equal(validarCNPJ('00000000000000'), false);
});

test('CA-20: package.json sem dependências e com script test', () => {
  const pkg = require('../package.json');
  assert.equal(pkg.dependencies, undefined);
  assert.equal(pkg.devDependencies, undefined);
  assert.equal(pkg.optionalDependencies, undefined);
  assert.equal(pkg.scripts.test, 'node --test test/validar.test.js');
});

test('casos de borda: formatos e caracteres não aceitos são malformados', () => {
  const malformados = [
    '   ',
    '529.982.247-255',
    '529.982.247/0001-25',
    '11.222.333-0001/81',
    '５２９９８２２４７２５',
    '529 982 247 25',
    '529.982.247-25\n',
    '52998224725-',
    '529.982.247-25\t',
  ];
  for (const m of malformados) {
    assert.equal(validarDocumento(m).status, 'malformado', JSON.stringify(m));
  }
});

test('casos de borda: validarCPF e validarCNPJ recusam entrada fora do formato', () => {
  assert.equal(validarCPF('529.982.247-25'), false);
  assert.equal(validarCNPJ('1122233300018'), false);
});
