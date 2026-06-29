// netlify/functions/homebrew.js
const fs = require('fs');
const path = require('path');

// Caminho para o arquivo de dados
const DATA_PATH = path.join(__dirname, 'homebrew-data.json');

// Função para ler os dados
function readData() {
  try {
    if (fs.existsSync(DATA_PATH)) {
      const data = fs.readFileSync(DATA_PATH, 'utf8');
      return JSON.parse(data);
    }
  } catch (e) {
    console.error('Erro ao ler dados:', e);
  }
  return { homebrew: [] };
}

// Função para escrever os dados
function writeData(data) {
  try {
    fs.writeFileSync(DATA_PATH, JSON.stringify(data, null, 2), 'utf8');
    return true;
  } catch (e) {
    console.error('Erro ao escrever dados:', e);
    return false;
  }
}

exports.handler = async (event, context) => {
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Content-Type': 'application/json',
  };

  // Responder preflight requests
  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 200, headers, body: '' };
  }

  const data = readData();

  // GET - Buscar todos os homebrews
  if (event.httpMethod === 'GET') {
    return {
      statusCode: 200,
      headers,
      body: JSON.stringify(data.homebrew || [])
    };
  }

  // POST - Adicionar novo homebrew
  if (event.httpMethod === 'POST') {
    try {
      const newItem = JSON.parse(event.body);
      if (!data.homebrew) data.homebrew = [];
      
      // Verificar se já existe com esse nome
      const exists = data.homebrew.some(h => h.nome === newItem.nome);
      if (exists) {
        return {
          statusCode: 400,
          headers,
          body: JSON.stringify({ error: 'Já existe um homebrew com este nome.' })
        };
      }
      
      data.homebrew.push(newItem);
      
      if (writeData(data)) {
        return {
          statusCode: 201,
          headers,
          body: JSON.stringify(newItem)
        };
      } else {
        return {
          statusCode: 500,
          headers,
          body: JSON.stringify({ error: 'Erro ao salvar dados.' })
        };
      }
    } catch (e) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ error: 'Dados inválidos.' })
      };
    }
  }

  // DELETE - Remover homebrew
  if (event.httpMethod === 'DELETE') {
    try {
      const { nome } = JSON.parse(event.body);
      const index = data.homebrew.findIndex(h => h.nome === nome);
      if (index === -1) {
        return {
          statusCode: 404,
          headers,
          body: JSON.stringify({ error: 'Homebrew não encontrado.' })
        };
      }
      data.homebrew.splice(index, 1);
      
      if (writeData(data)) {
        return {
          statusCode: 200,
          headers,
          body: JSON.stringify({ success: true })
        };
      } else {
        return {
          statusCode: 500,
          headers,
          body: JSON.stringify({ error: 'Erro ao salvar dados.' })
        };
      }
    } catch (e) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ error: 'Dados inválidos.' })
      };
    }
  }

  return {
    statusCode: 405,
    headers,
    body: JSON.stringify({ error: 'Método não permitido.' })
  };
};