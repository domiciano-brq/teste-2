#!/usr/bin/env node
'use strict';

const FORMATO = /^(\d{11}|\d{3}\.\d{3}\.\d{3}-\d{2}|\d{14}|\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2})$/;
const PESOS_CNPJ_1 = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
const PESOS_CNPJ_2 = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];

function somenteDigitos(texto) {
  return texto.replace(/[.\-\/]/g, '');
}

function repetido(digitos) {
  return /^(\d)\1*$/.test(digitos);
}

function dvCPF(d, n) {
  let soma = 0;
  for (let i = 0; i < n; i++) soma += d[i] * (n + 1 - i);
  const r = (soma * 10) % 11;
  return r === 10 ? 0 : r;
}

function dvCNPJ(d, pesos) {
  let soma = 0;
  for (let i = 0; i < pesos.length; i++) soma += d[i] * pesos[i];
  const r = soma % 11;
  return r < 2 ? 0 : 11 - r;
}

function validarCPF(digitos) {
  if (!/^\d{11}$/.test(digitos) || repetido(digitos)) return false;
  const d = digitos.split('').map(Number);
  return dvCPF(d, 9) === d[9] && dvCPF(d, 10) === d[10];
}

function validarCNPJ(digitos) {
  if (!/^\d{14}$/.test(digitos) || repetido(digitos)) return false;
  const d = digitos.split('').map(Number);
  return dvCNPJ(d, PESOS_CNPJ_1) === d[12] && dvCNPJ(d, PESOS_CNPJ_2) === d[13];
}

function validarDocumento(entrada) {
  const texto = String(entrada).replace(/^ +| +$/g, '');
  if (!FORMATO.test(texto)) return { status: 'malformado', tipo: null };

  const digitos = somenteDigitos(texto);
  const tipo = digitos.length === 11 ? 'CPF' : 'CNPJ';
  const valido = tipo === 'CPF' ? validarCPF(digitos) : validarCNPJ(digitos);
  return { status: valido ? 'valido' : 'invalido', tipo };
}

function main(args) {
  if (args.length !== 1) {
    process.stderr.write('Uso: node validar.js <documento>\n');
    return 1;
  }

  const resultado = validarDocumento(args[0]);
  if (resultado.status === 'malformado') {
    process.stderr.write(
      'Erro: documento malformado. Informe 11 dígitos (CPF) ou 14 dígitos (CNPJ), com ou sem máscara.\n'
    );
    return 1;
  }

  const texto = resultado.status === 'valido' ? 'válido' : 'inválido';
  process.stdout.write(`${resultado.tipo}: ${texto}\n`);
  return resultado.status === 'valido' ? 0 : 1;
}

module.exports = { validarDocumento, validarCPF, validarCNPJ };

if (require.main === module) {
  process.exitCode = main(process.argv.slice(2));
}
