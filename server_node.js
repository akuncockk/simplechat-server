const http = require('http');
const fs = require('fs');
const url = require('url');

const MSG_FILE = './messages.txt';
const MAX_MSG = 50;

const server = http.createServer((req, res) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Content-Type', 'text/plain');

    const q = url.parse(req.url, true).query;
    const action = q.a || '';

    if (action === 'ping') {
        res.end('PONG');

    } else if (action === 'get') {
        const since = parseInt(q.s) || 0;
        try {
            const data = fs.existsSync(MSG_FILE)
                ? fs.readFileSync(MSG_FILE, 'utf8') : '';
            const lines = data.split('\n').filter(l => l.trim());
            const result = lines.filter(l => {
                const p = l.split('|');
                return p.length >= 3 && parseInt(p[2]) > since;
            });
            res.end(result.join('\n'));
        } catch(e) { res.end(''); }

    } else if (action === 'send' && req.method === 'POST') {
        let body = '';
        req.on('data', d => body += d);
        req.on('end', () => {
            const params = new URLSearchParams(body);
            const user = (params.get('u') || 'anon')
                .replace(/[^a-zA-Z0-9_]/g,'').substring(0,12);
            const msg = (params.get('m') || '').substring(0,200);

            if (!msg) { res.end('ERR:empty'); return; }

            const line = user + '|' + msg + '|' + Date.now();
            let lines = [];
            try {
                if (fs.existsSync(MSG_FILE))
                    lines = fs.readFileSync(MSG_FILE,'utf8')
                        .split('\n').filter(l=>l.trim());
            } catch(e){}
            lines.push(line);
            if (lines.length > MAX_MSG)
                lines = lines.slice(-MAX_MSG);
            fs.writeFileSync(MSG_FILE, lines.join('\n') + '\n');
            res.end('OK');
        });
    } else {
        res.end('SimpleChat Node Server v1.0');
    }
});

const PORT = process.env.PORT || 8080;
server.listen(PORT, '0.0.0.0', () => {
    console.log('Server jalan di port ' + PORT);
});
