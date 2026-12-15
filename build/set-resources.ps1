# Replaces the icon and version info in an .exe (Windows API, no extra tools).
param([string]$Exe, [string]$Ico, [string]$VersionBin)
$ErrorActionPreference = 'Stop'
Add-Type -TypeDefinition @'
using System;
using System.Collections.Generic;
using System.ComponentModel;
using System.IO;
using System.Runtime.InteropServices;
public static class Res {
  const CharSet U = CharSet.Unicode;
  [DllImport("kernel32", CharSet = U, SetLastError = true)] static extern IntPtr LoadLibraryEx(string f, IntPtr h, uint flags);
  [DllImport("kernel32", SetLastError = true)] static extern bool FreeLibrary(IntPtr m);
  delegate bool NameCb(IntPtr m, IntPtr type, IntPtr name, IntPtr p);
  delegate bool LangCb(IntPtr m, IntPtr type, IntPtr name, ushort lang, IntPtr p);
  [DllImport("kernel32", CharSet = U)] static extern bool EnumResourceNames(IntPtr m, IntPtr type, NameCb cb, IntPtr p);
  [DllImport("kernel32", CharSet = U)] static extern bool EnumResourceLanguages(IntPtr m, IntPtr type, IntPtr name, LangCb cb, IntPtr p);
  [DllImport("kernel32", CharSet = U, SetLastError = true)] static extern IntPtr BeginUpdateResource(string f, bool del);
  [DllImport("kernel32", CharSet = U, SetLastError = true)] static extern bool UpdateResource(IntPtr h, IntPtr type, IntPtr name, ushort lang, byte[] data, uint size);
  [DllImport("kernel32", CharSet = U, SetLastError = true)] static extern bool EndUpdateResource(IntPtr h, bool discard);
  static void Ok(bool b) { if (!b) throw new Win32Exception(Marshal.GetLastWin32Error()); }
  public static void Set(string exe, string ico, string ver) {
    var old = new List<Tuple<int, IntPtr, ushort>>();
    IntPtr m = LoadLibraryEx(exe, IntPtr.Zero, 2);
    Ok(m != IntPtr.Zero);
    foreach (int t in new[] { 3, 14, 16 }) {
      EnumResourceNames(m, (IntPtr)t, (a, ty, n, p) => {
        if (((long)n >> 16) != 0) throw new Exception("Named resource is not supported");
        EnumResourceLanguages(a, ty, n, (a2, t2, n2, l, p2) => { old.Add(Tuple.Create(t, n, l)); return true; }, IntPtr.Zero);
        return true;
      }, IntPtr.Zero);
    }
    FreeLibrary(m);
    IntPtr h = BeginUpdateResource(exe, false);
    Ok(h != IntPtr.Zero);
    foreach (var o in old) Ok(UpdateResource(h, (IntPtr)o.Item1, o.Item2, o.Item3, null, 0));
    byte[] f = File.ReadAllBytes(ico);
    int count = BitConverter.ToUInt16(f, 4);
    var g = new MemoryStream();
    g.Write(f, 0, 6);
    for (int i = 0; i < count; i++) {
      int e = 6 + i * 16, size = BitConverter.ToInt32(f, e + 8), off = BitConverter.ToInt32(f, e + 12);
      var img = new byte[size];
      Array.Copy(f, off, img, 0, size);
      Ok(UpdateResource(h, (IntPtr)3, (IntPtr)(i + 1), 1033, img, (uint)size));
      g.Write(f, e, 12);
      g.Write(BitConverter.GetBytes((ushort)(i + 1)), 0, 2);
    }
    Ok(UpdateResource(h, (IntPtr)14, (IntPtr)1, 1033, g.ToArray(), (uint)g.Length));
    byte[] v = File.ReadAllBytes(ver);
    Ok(UpdateResource(h, (IntPtr)16, (IntPtr)1, 1033, v, (uint)v.Length));
    Ok(EndUpdateResource(h, false));
  }
}
'@
[Res]::Set($Exe, $Ico, $VersionBin)
