// netlify/functions/homebrew.js
const fs = require('fs');
const path = require('path');

// Usando /tmp que é o único diretório com permissão de escrita no Netlify
const DATA_PATH = '/tmp/homebrew-data.json';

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
  // Se não existir, retorna dados vazios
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

  // Responder preflight requests (CORS)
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
      console.log('📥 POST recebido');
      const newItem = JSON.parse(event.body);
      
      if (!data.homebrew) data.homebrew = [];
      
      // Verificar se já existe
      const exists = data.homebrew.some(h => h.nome === newItem.nome);
      if (exists) {
        return {
          statusCode: 400,
          headers,
          body: JSON.stringify({ error: 'Já existe um homebrew com este nome.' })
        };
      }
      
      data.homebrew.push(newItem);
      
      // Tenta salvar
      const saved = writeData(data);
      
      if (saved) {
        console.log('✅ Homebrew salvo com sucesso!');
        return {
          statusCode: 201,
          headers,
          body: JSON.stringify(newItem)
        };
      } else {
        console.error('❌ Falha ao salvar dados');
        return {
          statusCode: 500,
          headers,
          body: JSON.stringify({ error: 'Erro ao salvar dados.' })
        };
      }
    } catch (e) {
      console.error('❌ Erro no POST:', e);
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ error: 'Dados inválidos: ' + e.message })
      };
    }
  }

  // DELETE - Remover homebrew
  if (event.httpMethod === 'DELETE') {
    try {
      const { nome } = JSON.parse(event.body);
      console.log('🗑️ Deletando:', nome);
      
      const index = data.homebrew.findIndex(h => h.nome === nome);
      if (index === -1) {
        return {
          statusCode: 404,
          headers,
          body: JSON.stringify({ error: 'Homebrew não encontrado.' })
        };
      }
      data.homebrew.splice(index, 1);
      
      const saved = writeData(data);
      
      if (saved) {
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
      console.error('❌ Erro no DELETE:', e);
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
