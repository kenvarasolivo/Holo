using System;
using System.IO;
using System.Drawing;
using System.Windows.Forms;
using System.Runtime.InteropServices;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

sealed class Holo : Form {
    const string Home = "https://holo.local/index.html";
    readonly WebView2 view = new WebView2();
    readonly Timer watchdog = new Timer { Interval = 100 };
    readonly bool test;
    bool passed;
    bool armed, held, frames, practice;
    long lastFrame;
    readonly System.Diagnostics.Stopwatch clock = System.Diagnostics.Stopwatch.StartNew();

    [DllImport("user32.dll")] static extern bool SetProcessDPIAware();
    [DllImport("user32.dll")] static extern IntPtr GetForegroundWindow();
    [DllImport("user32.dll")] static extern bool RegisterHotKey(IntPtr hwnd,int id,uint modifiers,uint key);
    [DllImport("user32.dll")] static extern bool UnregisterHotKey(IntPtr hwnd,int id);
    [DllImport("user32.dll")] static extern bool SetCursorPos(int x,int y);
    [DllImport("user32.dll")] static extern void mouse_event(uint flags,uint x,uint y,int data,UIntPtr extra);
    [DllImport("user32.dll")] static extern void keybd_event(byte key,byte scan,uint flags,UIntPtr extra);

    void Mouse(uint flags,int data=0) {
        if(!test) mouse_event(flags,0,0,data,UIntPtr.Zero);
    }
    void Key(byte key,bool up) {
        if(!test) keybd_event(key,0,up ? 2u : 0u,UIntPtr.Zero);
    }
    void Chord(byte modifier,byte key) {
        Key(modifier,false); Key(key,false); Key(key,true); Key(modifier,true);
    }
    void Release() {
        if(held) Mouse(4);
        held=false;
    }
    void Stop(string reason="Camera off") {
        if(!armed) return;
        armed=false;
        Release();
        if(!test) UnregisterHotKey(Handle,1);
        Text="Holo for Windows";
        try { if(view.CoreWebView2!=null) view.CoreWebView2.PostWebMessageAsString(reason); } catch(COMException) {}
    }
    void Receive(string s) {
        if((s=="arm" || s=="practice") && !armed && WindowState!=FormWindowState.Minimized && (test || GetForegroundWindow()==Handle)) {
            if(!test && !RegisterHotKey(Handle,1,0x4006,0x77)) {
                view.CoreWebView2.PostWebMessageAsString("Stop shortcut unavailable");
                return;
            }
            armed=true; frames=false; lastFrame=clock.ElapsedMilliseconds;
            practice=s=="practice";
            Text=practice?"Holo | Practice only":"Holo active | Ctrl + Shift + F8 to stop";
            if(view.CoreWebView2!=null) view.CoreWebView2.PostWebMessageAsString(practice?"practice":"armed");
            return;
        }
        if(!armed) return;
        if(s=="stop") { Stop(); return; }
        if(s=="frame") { lastFrame=clock.ElapsedMilliseconds; frames=true; return; }
        if(!frames || practice) return;
        if(s=="up") { Release(); return; }
        if(s.StartsWith("move ")) {
            string[] parts=s.Split(' ');
            int x,y;
            if(parts.Length!=3 || !int.TryParse(parts[1],out x) || !int.TryParse(parts[2],out y)
                || x<0 || y<0 || x>10000 || y>10000) return;
            Rectangle r=SystemInformation.VirtualScreen;
            if(!test) SetCursorPos(r.Left+x*(r.Width-1)/10000,r.Top+y*(r.Height-1)/10000);
            return;
        }
        if(held) return;
        switch(s) {
            case "down": Mouse(2); held=true; break;
            case "click": Mouse(2); Mouse(4); break;
            case "right": Mouse(8); Mouse(16); break;
            case "wheelUp": Mouse(0x800,120); break;
            case "wheelDown": Mouse(0x800,-120); break;
            case "zoomIn": case "zoomOut":
                Key(17,false); Mouse(0x800,s=="zoomIn"?120:-120); Key(17,true); break;
            case "switch": Chord(18,9); break;
            case "tasks": Chord(91,9); break;
            case "desktop": Chord(91,68); break;
        }
    }

    protected override void WndProc(ref Message m) {
        if(m.Msg==0x312 && m.WParam.ToInt32()==1) Stop();
        base.WndProc(ref m);
    }
    Holo(bool dryRun) {
        test=dryRun;
        Text="Holo for Windows";
        TopMost=!test;
        if(test) { Opacity=0; ShowInTaskbar=false; }
        FormBorderStyle=FormBorderStyle.FixedSingle;
        MaximizeBox=false;
        BackColor=Color.FromArgb(41,41,66);
        float scale;
        using(Graphics g=CreateGraphics()) scale=g.DpiX/96f;
        Rectangle area=Screen.PrimaryScreen.WorkingArea;
        ClientSize=new Size((int)(324*scale),Math.Min((int)(590*scale),area.Height-60));
        StartPosition=FormStartPosition.Manual;
        Location=new Point(area.Right-Width-18,area.Top+12);
        view.Dock=DockStyle.Fill;
        Controls.Add(view);
        Resize+=delegate { if(WindowState==FormWindowState.Minimized) Stop(); };
        FormClosing+=delegate { Stop(); };
        watchdog.Tick+=delegate {
            if(test && clock.ElapsedMilliseconds>18000) { Close(); return; }
            if(armed && clock.ElapsedMilliseconds-lastFrame>(frames?900:30000)) Stop("Camera timeout");
        };
        watchdog.Start();
    }
    protected override async void OnShown(EventArgs args) {
        base.OnShown(args);
        try {
            string profile=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"Holo",test?"TestWebView":"WebView");
            var env=await CoreWebView2Environment.CreateAsync(null,profile);
            await view.EnsureCoreWebView2Async(env);
            var core=view.CoreWebView2;
            core.Settings.AreDevToolsEnabled=false;
            core.Settings.AreBrowserAcceleratorKeysEnabled=false;
            core.Settings.AreDefaultContextMenusEnabled=false;
            core.Settings.IsZoomControlEnabled=false;
            core.SetVirtualHostNameToFolderMapping("holo.local",Path.Combine(AppDomain.CurrentDomain.BaseDirectory,"site"),CoreWebView2HostResourceAccessKind.Deny);
            core.NavigationStarting+=(o,e)=>{ Stop(); e.Cancel=e.Uri!=Home; };
            core.NewWindowRequested+=(o,e)=>e.Handled=true;
            core.PermissionRequested+=(o,e)=>{
                if(test || !armed || e.PermissionKind!=CoreWebView2PermissionKind.Camera || new Uri(e.Uri).Host!="holo.local") e.State=CoreWebView2PermissionState.Deny;
            };
            core.WebMessageReceived+=(o,e)=>{
                if(e.Source==Home) Receive(e.TryGetWebMessageAsString());
                if(test && armed && frames) {
                    Receive("down");
                    Message msg=Message.Create(Handle,0x312,new IntPtr(1),IntPtr.Zero);
                    WndProc(ref msg);
                    passed=!held && !armed;
                    BeginInvoke(new Action(Close));
                }
            };
            if(test) {
                await core.AddScriptToExecuteOnDocumentCreatedAsync(@"
                    navigator.mediaDevices.getUserMedia=async()=>{
                      const c=document.createElement('canvas');
                      c.width=640;c.height=480;
                      setInterval(()=>c.getContext('2d').fillRect(0,0,640,480),50);
                      return c.captureStream(20)
                    };
                    window.addEventListener('load',()=>chrome.webview.postMessage('arm'));
                ");
            }
            core.ProcessFailed+=delegate { Stop(); };
            core.Navigate(Home);
        } catch(Exception e) {
            Stop(); if(!test) MessageBox.Show(e.Message,"Holo startup"); Close();
        }
    }
    [STAThread] static int Main(string[] args) {
        SetProcessDPIAware();
        Application.EnableVisualStyles();
        bool test=args.Length==1 && args[0]=="--self-test";
        using(var app=new Holo(test)) {
            if(test) {
                app.Receive("down"); if(app.held) return 1;
                app.Receive("practice"); app.Receive("frame"); app.Receive("down");
                if(app.held || !app.practice) return 5;
                app.Stop();
                app.Receive("arm"); app.Receive("frame"); app.Receive("down");
                if(!app.held) return 2;
                app.Stop(); if(app.held || app.armed) return 3;
                app.frames=false;
            }
            Application.Run(app);
            if(test && !app.passed) return 4;
        }
        return 0;
    }
}
