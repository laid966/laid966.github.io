// The token lives only in this module, never in a URL, storage or a preview.
const ownerId = 279649406;
const path = '/repos/laid966/laid966.github.io/contents/content.json';
let token = '';
let sha = '';

async function request(route, credential, body, method) {
  let response;
  try {
    response = await fetch('https://api.github.com' + route, {
      method: method || (body ? 'PUT' : 'GET'),
      credentials: 'omit',
      redirect: 'error',
      cache: 'no-store',
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: 'Bearer ' + credential,
        ...(body && { 'Content-Type': 'application/json' }),
      },
      body: body && JSON.stringify(body),
    });
  } catch {
    throw Error('无法连接 GitHub，请检查网络（或代理）后重试。');
  }
  if (!response.ok) {
    let detail = '';
    try {
      const info = await response.json();
      detail = info && info.message ? '（GitHub: ' + info.message + '）' : '';
    } catch {}
    const messages = {
      401: '令牌无效或已过期，请重新登录。',
      403: '权限不足或请求过于频繁：请确认令牌未过期、未被拒绝。若用经典令牌请勾选 repo；若用精细令牌请把 Contents 设为 Read and write，并授权 laid966.github.io 仓库。',
      404: '无法访问网站仓库：请检查令牌的仓库授权范围是否包含 laid966.github.io（精细令牌需在 Only select repositories 中勾选它）。',
      409: '云端内容已被更新。请先下载备份，再刷新页面重新登录后合并修改。',
      422: '提交未通过校验，请备份草稿并检查云端版本。',
    };
    throw Error((messages[response.status] || 'GitHub 请求失败 (' + response.status + ')') + detail);
  }
  return response.json();
}

export async function login(credential) {
  if (!credential) throw Error('请输入 GitHub 访问令牌。');
  const user = await request('/user', credential);
  if (user.id !== ownerId) throw Error('仅限本站所有者账号 laid966 登录。');
  const file = await request(path + '?ref=main', credential);
  let decoded;
  try {
    const bytes = Uint8Array.from(atob(String(file.content).replace(/\n/g, '')), (c) => c.charCodeAt(0));
    decoded = JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    throw Error('读取云端 content.json 失败，请稍后重试。');
  }
  if (!decoded || !decoded.zh || !decoded.en) throw Error('云端 content.json 格式异常，已取消登录。');
  token = credential;
  sha = file.sha;
  return decoded;
}

export async function publish(data) {
  if (!token || !sha) throw Error('登录已失效，请重新登录。');
  const bytes = new TextEncoder().encode(JSON.stringify(data, null, 2) + '\n');
  if (bytes.length > 950000) throw Error('内容过大，请压缩照片再试。');
  let binary = '';
  for (let i = 0; i < bytes.length; i += 8192)
    binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
  const result = await request(path, token, {
    branch: 'main',
    sha,
    message: 'Update bilingual portfolio and résumé',
    content: btoa(binary),
  });
  sha = result && result.content ? result.content.sha : sha;
  return result && result.commit ? result.commit.sha : '';
}

export function logout() {
  token = sha = '';
}
