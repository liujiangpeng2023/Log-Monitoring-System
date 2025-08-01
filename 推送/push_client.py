#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
日志推送客户端
支持向日志监控系统推送日志数据
"""

import requests
import json
import time
from datetime import datetime

class LogClient:
    def __init__(self, server_url="http://localhost:5555"):
        """
        初始化日志客户端
        
        Args:
            server_url: 日志服务器地址
        """
        self.server_url = server_url.rstrip('/')
        self.api_url = f"{self.server_url}/api/logs"
    
    def push(self, message, level="info", source="Python脚本", metadata=None):
        """
        推送单条日志
        
        Args:
            message: 日志消息
            level: 日志级别 (info, success, warning, error)
            source: 日志来源
            metadata: 额外的元数据
        
        Returns:
            bool: 推送是否成功
        """
        data = {
            "message": str(message),
            "level": level.lower(),
            "source": source,
            "metadata": metadata or {}
        }
        
        try:
            response = requests.post(self.api_url, json=data, timeout=5)
            if response.status_code == 200:
                print(f"✅ [{level.upper()}] {message}")
                return True
            else:
                print(f"❌ 推送失败 ({response.status_code}): {response.text}")
                return False
        except requests.exceptions.RequestException as e:
            print(f"❌ 网络错误: {e}")
            return False
    
    def info(self, message, source="Python脚本"):
        """推送信息日志"""
        return self.push(message, "info", source)
    
    def success(self, message, source="Python脚本"):
        """推送成功日志"""
        return self.push(message, "success", source)
    
    def warning(self, message, source="Python脚本"):
        """推送警告日志"""
        return self.push(message, "warning", source)
    
    def error(self, message, source="Python脚本"):
        """推送错误日志"""
        return self.push(message, "error", source)

# 全局实例
log_client = LogClient()

# 便捷函数
def push_log(message, level="info", source="Python脚本"):
    """推送日志的便捷函数"""
    return log_client.push(message, level, source)

def log_info(message, source="Python脚本"):
    """推送信息日志"""
    return log_client.info(message, source)

def log_success(message, source="Python脚本"):
    """推送成功日志"""
    return log_client.success(message, source)

def log_warning(message, source="Python脚本"):
    """推送警告日志"""
    return log_client.warning(message, source)

def log_error(message, source="Python脚本"):
    """推送错误日志"""
    return log_client.error(message, source)

# 测试代码
if __name__ == "__main__":
    print("🚀 日志推送客户端测试")
    print("=" * 40)
    
    # 测试各种级别的日志
    log_info("程序启动", "测试脚本")
    time.sleep(0.5)
    
    log_success("数据处理完成", "数据处理模块")
    time.sleep(0.5)
    
    log_warning("内存使用率过高", "系统监控")
    time.sleep(0.5)
    
    log_error("数据库连接失败", "数据库模块")
    time.sleep(0.5)
    
    log_info("测试完成", "测试脚本")
    
    print("=" * 40)
    print("✅ 测试完成！请查看Web界面: http://localhost:5555")