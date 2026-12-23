// The token lives only in this module, never in a URL, storage or a preview.
const ownerId = 279649406;
const path = '/repos/laid966/laid966.github.io/contents/content.json';
let token = '';
let sha = '';

async function request(route, credential, body) {
  const response = await fetch('https://api.github.com' + route, {
    method: body ? 'PUT' : 'GET',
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
  if (!response.ok) {
    const messages = {
      401: '令牌无效或已过期，请重新登录。',
      403: '权限不足或请求过多。请检查令牌的仓库范围和 Contents 读写权限。',
      404: '无法访问网站仓库，请检查令牌的授权范围。',
      409: '云端版本已更新。请先导出备份，再刷新并合并修改。',
      422: '提交未通过校验，请备份草稿并检查云端版本。',
    };
    throw Error(messages[response.status] || 'GitHub 请求失败 (' + response.status + ')');
  }
  return response.json();
}

export async function login(credential) {
  const user = await request('/user', credential);
  if (user.id !== ownerId) throw Error('仅限本站所有者登录。');
  const file = await request(path + '?ref=main', credential);
  const decoded = Uint8Array.from(atob(file.content), (c) => c.charCodeAt(0));
  const data = JSON.parse(new TextDecoder().decode(decoded));
  token = credential;
  sha = file.sha;
  return data;
}

export async function publish(data) {
  if (!token || !sha) throw Error('请重新登录。');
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
  sha = result.content.sha;
  return result.commit.sha;
}

export function logout() {
  token = sha = '';
}
