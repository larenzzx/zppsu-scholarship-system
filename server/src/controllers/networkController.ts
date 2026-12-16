import os from 'os';
import { Request, Response } from 'express';

export interface DetectedNetworkInterface {
  name: string;
  address: string;
  isVirtual: boolean;
  isRecommended: boolean;
}

const VIRTUAL_ADAPTER_PATTERN =
  /(vethernet|hyper-v|wsl|virtualbox|vmware|docker|vbox|loopback|tailscale|zerotier|hamachi|nordlynx|wireguard|bluetooth|teredo|isatap|local area connection\*|tap-|wintun|openvpn|radmin|npcap|virtual|br-|virbr)/i;

const WIFI_ADAPTER_PATTERN = /(wi-?fi|wireless|wlan)/i;
const ETHERNET_ADAPTER_PATTERN = /(ethernet|en0|eth0)/i;

function isPrivateIpv4(ip: string): boolean {
  if (ip.startsWith('192.168.') || ip.startsWith('10.')) return true;
  const match = ip.match(/^172\.(\d+)\./);
  if (match) {
    const secondOctet = Number(match[1]);
    return secondOctet >= 16 && secondOctet <= 31;
  }
  return false;
}

function isLinkLocal(ip: string): boolean {
  return ip.startsWith('169.254.');
}

function isKnownVirtualSubnet(ip: string): boolean {
  // VirtualBox Host-Only default subnet
  return ip.startsWith('192.168.56.');
}

function scoreInterface(name: string, address: string, isVirtual: boolean): number {
  let score = 0;
  if (!isVirtual) score += 100;
  if (isPrivateIpv4(address)) score += 50;
  if (address.startsWith('192.168.')) score += 20;
  if (WIFI_ADAPTER_PATTERN.test(name)) score += 40;
  else if (ETHERNET_ADAPTER_PATTERN.test(name)) score += 25;
  if (isKnownVirtualSubnet(address)) score -= 120;
  if (isLinkLocal(address)) score -= 200;
  return score;
}

export const getNetworkInfo = (_req: Request, res: Response): void => {
  try {
    const rawInterfaces = os.networkInterfaces();
    const candidates: Array<DetectedNetworkInterface & { score: number }> = [];

    for (const [name, entries] of Object.entries(rawInterfaces)) {
      if (!entries) continue;
      for (const entry of entries) {
        const family = String(entry.family);
        if ((family !== 'IPv4' && family !== '4') || entry.internal) continue;
        if (isLinkLocal(entry.address)) continue;

        const isVirtual = VIRTUAL_ADAPTER_PATTERN.test(name) || isKnownVirtualSubnet(entry.address);
        candidates.push({
          name,
          address: entry.address,
          isVirtual,
          isRecommended: false,
          score: scoreInterface(name, entry.address, isVirtual),
        });
      }
    }

    candidates.sort((a, b) => b.score - a.score);

    const seen = new Set<string>();
    const interfaces: DetectedNetworkInterface[] = [];
    for (const item of candidates) {
      if (seen.has(item.address)) continue;
      seen.add(item.address);
      interfaces.push({
        name: item.name,
        address: item.address,
        isVirtual: item.isVirtual,
        isRecommended: interfaces.length === 0,
      });
    }

    const recommendedIp = interfaces[0]?.address || null;

    res.status(200).json({
      success: true,
      hostname: os.hostname(),
      recommendedIp,
      interfaces,
    });
  } catch (error) {
    console.error('Error detecting network interfaces:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to detect local network interfaces',
    });
  }
};
