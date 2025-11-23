#!/usr/bin/env python3
# -*- coding: utf-8 -*-

import http.server
import socketserver
import os
import urllib.parse
from urllib.parse import urlparse, parse_qs
import json
import base64
import hashlib
import time
from cryptography.hazmat.primitives import serialization, hashes
from cryptography.hazmat.primitives.asymmetric import padding
from cryptography.hazmat.backends import default_backend

# 全局字典，记录IP的访问时间
public_key_request_times = {}  # {ip: [timestamp1, timestamp2, ...]}
login_attempt_counts = {}      # {ip: [(timestamp1, success), (timestamp2, success), ...]}
# 清理函数，移除过期的记录
def cleanup_expired_records():
    current_time = time.time()
    
    # 清理公钥请求记录（保留最近1分钟的记录）
    for ip in list(public_key_request_times.keys()):
        public_key_request_times[ip] = [
            t for t in public_key_request_times[ip] 
            if current_time - t < 60  # 1分钟
        ]
        if not public_key_request_times[ip]:
            del public_key_request_times[ip]
    
    # 清理登录尝试记录（保留最近10分钟的记录）
    for ip in list(login_attempt_counts.keys()):
        login_attempt_counts[ip] = [
            (t, success) for t, success in login_attempt_counts[ip] 
            if current_time - t < 600  # 10分钟
        ]
        if not login_attempt_counts[ip]:
            del login_attempt_counts[ip]

class CustomHTTPRequestHandler(http.server.SimpleHTTPRequestHandler):
    
    def get_client_ip(self):
        """获取客户端IP地址"""
        # 优先获取X-Forwarded-For头，适用于代理/负载均衡场景
        x_forwarded_for = self.headers.get('X-Forwarded-For')
        if x_forwarded_for:
            return x_forwarded_for.split(',')[0].strip()
        
        # 其次获取X-Real-IP头
        x_real_ip = self.headers.get('X-Real-IP')
        if x_real_ip:
            return x_real_ip.strip()
        
        # 最后使用客户端地址
        return self.client_address[0]
    
    def get_public_key(self):
        """读取公钥"""
        try:
            with open('qyyx.pem', 'r', encoding='utf-8') as key_file:
                return key_file.read()
        except Exception as e:
            print(f"读取公钥失败: {e}")
            return None
    
    def decrypt_with_private_key(self, encrypted_data):
        """使用私钥解密数据"""
        try:
            # 读取私钥
            with open('qyyx.key', 'rb') as key_file:
                private_key = serialization.load_pem_private_key(
                    key_file.read(),
                    password=None,
                    backend=default_backend()
                )
            
            # 解密数据
            decrypted_data = private_key.decrypt(
                base64.b64decode(encrypted_data),
                padding.PKCS1v15()
            )
            
            return decrypted_data.decode('utf-8')
        except Exception as e:
            print(f"解密失败: {e}")
            return None
    
    def do_GET(self):
        # 路由处理
        if self.path == '/' or self.path == '/login':
            self.serve_login_page()
        elif self.path == '/main':
            self.serve_main_page()
        elif self.path == '/select':
            self.serve_select_page()
        elif self.path == '/api/public-key':
            self.serve_public_key()
        elif self.path.startswith('/certificate/'):
            # 提供证书图片文件
            self.serve_certificate_image()
        elif self.path.startswith('/images/') or self.path.endswith('.css') or self.path.endswith('.js'):
            # 静态资源直接提供
            super().do_GET()
        else:
            self.send_error(404, "Not Found")
    
    def serve_login_page(self):
        try:
            with open('login.html', 'r', encoding='utf-8') as f:
                content = f.read()
            
            self.send_response(200)
            self.send_header('Content-type', 'text/html; charset=utf-8')
            self.send_header('Cache-Control', 'no-cache')
            self.end_headers()
            self.wfile.write(content.encode('utf-8'))
        except FileNotFoundError:
            self.send_error(404, "Login page not found")
    
    def serve_main_page(self):
        # 检查会话token（简单验证）
        cookies = self.headers.get('Cookie', '')
        print(f"收到的cookies: {cookies}")  # 调试信息
        
        if 'sessionToken' not in cookies:
            print("未找到sessionToken，重定向到登录页面")  # 调试信息
            # 重定向到登录页面
            self.send_response(302)
            self.send_header('Location', '/login')
            self.end_headers()
            return
        
        print("找到sessionToken，提供主页面")  # 调试信息
        
        try:
            # 读取并加密edu.html内容
            with open('edu.html', 'r', encoding='utf-8') as f:
                content = f.read()
            
            # 简单的内容混淆（可以使用更复杂的加密）
            encrypted_content = self.encrypt_content(content)
            
            self.send_response(200)
            self.send_header('Content-type', 'text/html; charset=utf-8')
            self.send_header('Cache-Control', 'no-cache')
            self.end_headers()
            self.wfile.write(encrypted_content.encode('utf-8'))
        except FileNotFoundError:
            self.send_error(404, "Main page not found")
    
    def encrypt_content(self, content):
        # 在内容前添加解密脚本
        decrypt_script = '''
        <script>
        // 页面加载时检查会话
        (function() {
            const sessionToken = localStorage.getItem('sessionToken');
            const loginTime = localStorage.getItem('loginTime');
            
            console.log('检查会话状态:', sessionToken, loginTime);
            
            if (!sessionToken || !loginTime) {
                console.log('会话无效，跳转到登录页面');
                window.location.href = '/login';
                return;
            }
            
            // 检查会话是否过期（24小时）
            const currentTime = Date.now();
            const timeDiff = currentTime - parseInt(loginTime);
            const hoursDiff = timeDiff / (1000 * 60 * 60);
            
            console.log('会话时间差:', hoursDiff, '小时');
            
            if (hoursDiff >= 24) {
                console.log('会话已过期，清除并跳转到登录页面');
                localStorage.removeItem('sessionToken');
                localStorage.removeItem('loginTime');
                document.cookie = 'sessionToken=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;';
                window.location.href = '/login';
                return;
            }
            
            console.log('会话有效，设置cookie');
            // 设置cookie供服务器验证
            document.cookie = 'sessionToken=' + sessionToken + '; path=/';
        })();
        </script>
        '''
        
        # 在head标签后插入解密脚本
        if '<head>' in content:
            content = content.replace('<head>', '<head>' + decrypt_script)
        else:
            content = decrypt_script + content
            
        return content
    
    def serve_select_page(self):
        # 查询页面无需登录验证，直接提供访问
        try:
            with open('select.html', 'r', encoding='utf-8') as f:
                content = f.read()
            
            self.send_response(200)
            self.send_header('Content-type', 'text/html; charset=utf-8')
            self.send_header('Cache-Control', 'no-cache')
            self.end_headers()
            self.wfile.write(content.encode('utf-8'))
        except FileNotFoundError:
            self.send_error(404, "Select page not found")
    
    def serve_public_key(self):
        """提供公钥API，带频率限制"""
        # 清理过期记录
        cleanup_expired_records()
        
        # 获取客户端IP
        client_ip = self.get_client_ip()
        current_time = time.time()
        
        # 检查该IP在过去1分钟内的请求次数
        if client_ip not in public_key_request_times:
            public_key_request_times[client_ip] = []
        
        # 过滤出最近1分钟的请求
        recent_requests = [
            t for t in public_key_request_times[client_ip] 
            if current_time - t < 60  # 1分钟
        ]
        
        # 如果最近1分钟内已有10次请求，则拒绝
        if len(recent_requests) >= 10:
            self.send_response(429)  # Too Many Requests
            self.send_header('Content-type', 'application/json')
            self.send_header('Access-Control-Allow-Origin', '*')
            self.end_headers()
            response = {
                'success': False,
                'message': '请求过于频繁，请10分钟后再试'
            }
            self.wfile.write(json.dumps(response).encode())
            return
        
        # 记录本次请求时间
        public_key_request_times[client_ip].append(current_time)
        
        # 获取公钥
        public_key = self.get_public_key()
        if public_key:
            self.send_response(200)
            self.send_header('Content-type', 'application/json')
            self.send_header('Access-Control-Allow-Origin', '*')
            self.send_header('Cache-Control', 'no-cache')  # 不缓存公钥，确保获取最新
            self.end_headers()
            response = {
                'success': True,
                'publicKey': public_key
            }
            self.wfile.write(json.dumps(response).encode())
        else:
            self.send_response(500)
            self.send_header('Content-type', 'application/json')
            self.send_header('Access-Control-Allow-Origin', '*')
            self.end_headers()
            response = {
                'success': False,
                'message': '无法获取公钥'
            }
            self.wfile.write(json.dumps(response).encode())
    
    def serve_certificate_image(self):
        # 提供证书图片文件
        try:
            # 从URL中提取文件名并进行URL解码
            encoded_filename = self.path.split('/certificate/')[-1]
            filename = urllib.parse.unquote(encoded_filename)  # 解码URL编码的文件名
            filepath = os.path.join('certificate', filename)
            
            print(f"请求的文件: {encoded_filename} -> {filename}")
            print(f"文件路径: {filepath}")
            
            # 检查文件是否存在且是图片文件
            if os.path.exists(filepath) and (filename.lower().endswith('.jpg') or filename.lower().endswith('.jpeg')):
                # 读取图片文件
                with open(filepath, 'rb') as f:
                    image_data = f.read()
                
                # 发送响应头
                self.send_response(200)
                self.send_header('Content-type', 'image/jpeg')
                self.send_header('Content-Length', str(len(image_data)))
                self.send_header('Cache-Control', 'public, max-age=3600')  # 缓存1小时
                self.send_header('Access-Control-Allow-Origin', '*')  # 允许跨域访问
                self.send_header('Content-Disposition', f'inline; filename="{filename}"')  # 在浏览器中显示
                self.end_headers()
                
                # 发送图片数据
                self.wfile.write(image_data)
                
                print(f"成功提供证书图片: {filepath} (大小: {len(image_data)} 字节)")
                
            else:
                # 列出certificate文件夹中的所有文件以便调试
                if os.path.exists('certificate'):
                    files = os.listdir('certificate')
                    print(f"certificate文件夹中的文件: {files}")
                else:
                    print("certificate文件夹不存在")
                
                self.send_error(404, f"Certificate image not found: {filename}")
                print(f"证书图片未找到: {filepath}")
                
        except Exception as e:
            print(f"提供证书图片失败: {e}")
            import traceback
            traceback.print_exc()
            self.send_error(500, f"服务器错误: {str(e)}")

    def do_POST(self):
        if self.path == '/login':
            self.handle_login()
        elif self.path == '/save-image':
            self.handle_save_image()
        elif self.path == '/search-certificate':
            self.handle_search_certificate()
        else:
            self.send_error(404, "Not Found")
    
    def handle_login(self):
        """处理登录请求，带失败次数限制"""
        # 清理过期记录
        cleanup_expired_records()
        
        # 获取客户端IP
        client_ip = self.get_client_ip()
        current_time = time.time()
        
        # 检查该IP在过去10分钟内的登录尝试次数
        if client_ip not in login_attempt_counts:
            login_attempt_counts[client_ip] = []
        
        # 过滤出最近10分钟内的登录尝试（包括成功和失败）
        recent_attempts = [
            t for t, success in login_attempt_counts[client_ip] 
            if current_time - t < 600  # 10分钟
        ]
        
        # 如果最近10分钟内已有5次登录尝试（不论成功或失败），则拒绝
        if len(recent_attempts) >= 5:
            self.send_json_response({
                'success': False,
                'message': '登录尝试次数过多，请10分钟后再试'
            })
            return
        
        try:
            # 获取请求内容长度
            content_length = int(self.headers['Content-Length'])
            
            # 读取POST数据
            post_data = self.rfile.read(content_length)
            request_data = json.loads(post_data.decode('utf-8'))
            
            encrypted_username = request_data.get('username', '')
            encrypted_password = request_data.get('password', '')
            
            # 使用私钥解密
            username = self.decrypt_with_private_key(encrypted_username)
            password = self.decrypt_with_private_key(encrypted_password)
            
            # 记录登录尝试时间
            login_success = False
            
            if not username or not password:
                self.send_json_response({
                    'success': False,
                    'message': '解密失败'
                })
            else:
                # 验证账号密码
                if username == 'admin' and password == 'admin':
                    login_success = True
                    self.send_json_response({
                        'success': True,
                        'message': '登录成功'
                    })
                else:
                    self.send_json_response({
                        'success': False,
                        'message': '用户名或密码错误'
                    })
            
            # 记录本次登录尝试
            login_attempt_counts[client_ip].append((current_time, login_success))
                
        except Exception as e:
            print(f"登录处理失败: {e}")
            self.send_json_response({
                'success': False,
                'message': f'登录处理失败: {str(e)}'
            })
    
    def handle_save_image(self):
        try:
            # 获取内容长度
            content_length = int(self.headers['Content-Length'])
            
            # 读取POST数据
            post_data = self.rfile.read(content_length)
            
            # 解析multipart/form-data
            boundary = self.headers['Content-Type'].split('boundary=')[1]
            parts = post_data.split(('--' + boundary).encode())
            
            image_data = None
            filename = None
            
            for part in parts:
                if b'Content-Disposition: form-data; name="image"' in part:
                    # 提取图片数据
                    header_end = part.find(b'\r\n\r\n')
                    if header_end != -1:
                        image_data = part[header_end + 4:]
                        # 移除末尾的\r\n
                        if image_data.endswith(b'\r\n'):
                            image_data = image_data[:-2]
                
                elif b'Content-Disposition: form-data; name="filename"' in part:
                    # 提取文件名
                    header_end = part.find(b'\r\n\r\n')
                    if header_end != -1:
                        filename = part[header_end + 4:].decode('utf-8').strip()
                        if filename.endswith('\r\n'):
                            filename = filename[:-2]
            
            if image_data and filename:
                # 确保certificate文件夹存在
                os.makedirs('certificate', exist_ok=True)
                
                # 保存图片
                filepath = os.path.join('certificate', filename)
                with open(filepath, 'wb') as f:
                    f.write(image_data)
                
                # 发送成功响应
                self.send_response(200)
                self.send_header('Content-type', 'application/json')
                self.send_header('Access-Control-Allow-Origin', '*')
                self.end_headers()
                
                response = {'success': True, 'message': f'图片已保存到 {filepath}'}
                self.wfile.write(json.dumps(response).encode())
                
                print(f"图片已保存: {filepath}")
            else:
                raise Exception("无法解析图片数据或文件名")
                
        except Exception as e:
            print(f"保存图片失败: {e}")
            self.send_error(500, f"保存失败: {str(e)}")
    
    def do_OPTIONS(self):
        # 处理CORS预检请求
        self.send_response(200)
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        self.end_headers()
    
    def handle_search_certificate(self):
        try:
            # 获取内容长度
            content_length = int(self.headers['Content-Length'])
            
            # 读取POST数据
            post_data = self.rfile.read(content_length)
            request_data = json.loads(post_data.decode('utf-8'))
            
            full_name = request_data.get('fullName', '').strip()
            id_number = request_data.get('idNumber', '').strip()
            
            if not full_name:
                self.send_json_response({'success': False, 'message': '请提供姓名'})
                return
                
            if not id_number:
                self.send_json_response({'success': False, 'message': '请提供身份证号码'})
                return
            
            # 查找对应的证书文件（使用新的文件名格式：姓名_身份证号码.jpg）
            certificate_filename = f'{full_name}_{id_number}.jpg'
            certificate_path = os.path.join('certificate', certificate_filename)
            
            # 同时检查旧格式的文件（只有身份证号码）以保持向后兼容
            old_certificate_path = os.path.join('certificate', f'{id_number}.jpg')
            
            if os.path.exists(certificate_path):
                # 读取图片文件并转换为base64
                with open(certificate_path, 'rb') as f:
                    image_data = f.read()
                    image_base64 = base64.b64encode(image_data).decode('utf-8')
                
                self.send_json_response({
                    'success': True, 
                    'message': '查询成功',
                    'imageData': image_base64,
                    'filename': certificate_filename
                })
                
                print(f"证书查询成功: {certificate_path}")
                
            elif os.path.exists(old_certificate_path):
                # 兼容旧格式文件，但仍需要姓名和身份证号码都匹配
                # 这里可以添加额外的验证逻辑，比如从数据库或配置文件中验证姓名
                # 暂时允许查询旧格式文件
                with open(old_certificate_path, 'rb') as f:
                    image_data = f.read()
                    image_base64 = base64.b64encode(image_data).decode('utf-8')
                
                self.send_json_response({
                    'success': True, 
                    'message': '查询成功',
                    'imageData': image_base64,
                    'filename': f'{id_number}.jpg'
                })
                
                print(f"证书查询成功（旧格式）: {old_certificate_path}")
                
            else:
                self.send_json_response({
                    'success': False, 
                    'message': f'未找到姓名为 {full_name}、身份证号码为 {id_number} 的录取通知书，请检查信息是否正确'
                })
                
                print(f"证书未找到: {certificate_path} 和 {old_certificate_path}")
                
        except Exception as e:
            print(f"证书查询失败: {e}")
            self.send_json_response({'success': False, 'message': f'查询失败: {str(e)}'})
    
    def send_json_response(self, data):
        self.send_response(200)
        self.send_header('Content-type', 'application/json')
        self.send_header('Access-Control-Allow-Origin', '*')
        self.end_headers()
        self.wfile.write(json.dumps(data).encode())

if __name__ == "__main__":
    PORT = 8082
    
    with socketserver.TCPServer(("", PORT), CustomHTTPRequestHandler) as httpd:
        print(f"服务器运行在 http://localhost:{PORT}")
        print("支持图片保存到certificate文件夹")
        print(f"登录页面: http://localhost:{PORT}/login")
        print("采用RSA4096加解密，自己替换pem和key的内容谢谢")
        httpd.serve_forever()