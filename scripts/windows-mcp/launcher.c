#ifndef UNICODE
#define UNICODE
#endif
#ifndef _UNICODE
#define _UNICODE
#endif
#define WIN32_LEAN_AND_MEAN
#include <windows.h>
#include <sddl.h>
#include <objbase.h>
#include <stdio.h>
#include <wchar.h>

static int fail(const char *message, DWORD error) {
    fprintf(stderr, "%s (Windows error %lu)\n", message, (unsigned long)error);
    return 1;
}

static BOOL session_id(const wchar_t *id) {
    if (wcslen(id) != 36) return FALSE;
    for (size_t i = 0; i < 36; i++) {
        BOOL dash = i == 8 || i == 13 || i == 18 || i == 23;
        if (dash ? id[i] != L'-' : !wcschr(L"0123456789abcdefABCDEF", id[i])) return FALSE;
    }
    return TRUE;
}

static void pipe_name(wchar_t name[80], const wchar_t *id) {
    swprintf(name, 80, L"\\\\.\\pipe\\LunaGlyph-MCP-%ls", id);
}

static TOKEN_USER *process_user(HANDLE process) {
    HANDLE token;
    DWORD length = 0;
    TOKEN_USER *user = NULL;
    if (!OpenProcessToken(process, TOKEN_QUERY, &token)) return NULL;
    GetTokenInformation(token, TokenUser, NULL, 0, &length);
    if (length) user = LocalAlloc(LMEM_FIXED, length);
    if (user && !GetTokenInformation(token, TokenUser, user, length, &length)) {
        LocalFree(user);
        user = NULL;
    }
    CloseHandle(token);
    return user;
}

static PSECURITY_DESCRIPTOR current_user_descriptor(void) {
    TOKEN_USER *user = process_user(GetCurrentProcess());
    LPWSTR sid = NULL;
    PSECURITY_DESCRIPTOR descriptor = NULL;
    if (user && ConvertSidToStringSidW(user->User.Sid, &sid)) {
        wchar_t acl[256];
        if (swprintf(acl, 256, L"D:P(A;;GA;;;%ls)", sid) > 0) {
            ConvertStringSecurityDescriptorToSecurityDescriptorW(acl, SDDL_REVISION_1, &descriptor, NULL);
        }
        LocalFree(sid);
    }
    if (user) LocalFree(user);
    return descriptor;
}

static BOOL same_user(HANDLE other) {
    TOKEN_USER *self = process_user(GetCurrentProcess()), *peer = process_user(other);
    BOOL matches = self && peer && EqualSid(self->User.Sid, peer->User.Sid);
    if (self) LocalFree(self);
    if (peer) LocalFree(peer);
    return matches;
}

static BOOL file_identity(const wchar_t *file, BY_HANDLE_FILE_INFORMATION *identity) {
    HANDLE handle = CreateFileW(file, FILE_READ_ATTRIBUTES, FILE_SHARE_READ | FILE_SHARE_WRITE | FILE_SHARE_DELETE,
                                NULL, OPEN_EXISTING, 0, NULL);
    if (handle == INVALID_HANDLE_VALUE) return FALSE;
    BOOL result = GetFileInformationByHandle(handle, identity);
    CloseHandle(handle);
    return result;
}

static BOOL verify_server(HANDLE pipe) {
    ULONG pid;
    if (!GetNamedPipeServerProcessId(pipe, &pid)) return FALSE;
    HANDLE server = OpenProcess(PROCESS_QUERY_LIMITED_INFORMATION, FALSE, pid);
    if (!server) return FALSE;
    static wchar_t self_path[32768], server_path[32768];
    DWORD size = sizeof server_path / sizeof *server_path;
    DWORD self_size = GetModuleFileNameW(NULL, self_path, sizeof self_path / sizeof *self_path);
    BY_HANDLE_FILE_INFORMATION self, remote;
    BOOL matches = same_user(server) && self_size && self_size < sizeof self_path / sizeof *self_path &&
        QueryFullProcessImageNameW(server, 0, server_path, &size) &&
        file_identity(self_path, &self) && file_identity(server_path, &remote) &&
        self.dwVolumeSerialNumber == remote.dwVolumeSerialNumber &&
        self.nFileIndexHigh == remote.nFileIndexHigh && self.nFileIndexLow == remote.nFileIndexLow;
    CloseHandle(server);
    return matches;
}

static BOOL disconnected(DWORD error) {
    return error == ERROR_BROKEN_PIPE || error == ERROR_PIPE_NOT_CONNECTED ||
           error == ERROR_NO_DATA || error == ERROR_HANDLE_EOF;
}

// The input pump writes to the pipe while the main thread reads from it.
// Overlapped operations let both directions progress on the same handle.
static DWORD WINAPI write_to_pipe(void *opaque) {
    HANDLE pipe = opaque;
    HANDLE input = GetStdHandle(STD_INPUT_HANDLE);
    OVERLAPPED write = {0};
    write.hEvent = CreateEventW(NULL, TRUE, FALSE, NULL);
    if (!write.hEvent) return GetLastError();
    DWORD error = ERROR_SUCCESS;
    char buffer[16384];
    for (;;) {
        DWORD count;
        if (!ReadFile(input, buffer, sizeof buffer, &count, NULL)) {
            error = GetLastError();
            break;
        }
        if (!count) break;
        for (DWORD offset = 0; offset < count;) {
            DWORD sent = 0;
            ResetEvent(write.hEvent);
            if (!WriteFile(pipe, buffer + offset, count - offset, &sent, &write) &&
                (GetLastError() != ERROR_IO_PENDING || !GetOverlappedResult(pipe, &write, &sent, TRUE))) {
                error = GetLastError();
                goto finished;
            }
            if (!sent) { error = ERROR_WRITE_FAULT; goto finished; }
            offset += sent;
        }
    }
    // A client closing stdin releases its session after forwarding its input.
    if ((!error || disconnected(error)) && !FlushFileBuffers(pipe)) error = GetLastError();
finished:
    CloseHandle(write.hEvent);
    return disconnected(error) ? ERROR_SUCCESS : error;
}

static int relay(HANDLE pipe, HANDLE owner) {
    HANDLE output = GetStdHandle(STD_OUTPUT_HANDLE);
    OVERLAPPED read = {0};
    read.hEvent = CreateEventW(NULL, TRUE, FALSE, NULL);
    if (!read.hEvent) return fail("Could not create the drawing pipe read event", GetLastError());
    HANDLE writer = CreateThread(NULL, 0, write_to_pipe, pipe, 0, NULL);
    if (!writer) {
        CloseHandle(read.hEvent);
        return fail("Could not start the drawing pipe input pump", GetLastError());
    }
    DWORD error = ERROR_SUCCESS;
    char buffer[16384];
    for (;;) {
        DWORD count = 0;
        ResetEvent(read.hEvent);
        if (!ReadFile(pipe, buffer, sizeof buffer, &count, &read)) {
            error = GetLastError();
            if (error != ERROR_IO_PENDING) break;
            HANDLE waits[] = {read.hEvent, writer, owner};
            DWORD completed = WaitForMultipleObjects(owner ? 3 : 2, waits, FALSE, INFINITE);
            if (completed != WAIT_OBJECT_0) {
                if (completed == WAIT_OBJECT_0 + 2) {
                    error = ERROR_SUCCESS;
                } else if (completed == WAIT_OBJECT_0 + 1) {
                    if (!GetExitCodeThread(writer, &error)) error = GetLastError();
                } else error = GetLastError();
                CancelIoEx(pipe, &read);
                GetOverlappedResult(pipe, &read, &count, TRUE);
                break;
            }
            if (!GetOverlappedResult(pipe, &read, &count, FALSE)) {
                error = GetLastError();
                break;
            }
        }
        error = ERROR_SUCCESS;
        if (!count) break;
        for (DWORD offset = 0; offset < count;) {
            DWORD sent = 0;
            if (!WriteFile(output, buffer + offset, count - offset, &sent, NULL) || !sent) {
                error = GetLastError();
                goto finished;
            }
            offset += sent;
        }
    }
finished:
    // Closing the pipe and exiting also stops a writer waiting for console input.
    CloseHandle(writer);
    CloseHandle(read.hEvent);
    return !error || disconnected(error) ? 0 : fail("Drawing pipe transfer failed", error);
}

static int serve(const wchar_t *id, HANDLE owner) {
    wchar_t name[80];
    pipe_name(name, id);
    PSECURITY_DESCRIPTOR descriptor = current_user_descriptor();
    if (!descriptor) return fail("Cannot make a private drawing pipe", GetLastError());
    SECURITY_ATTRIBUTES security = {sizeof security, descriptor, FALSE};
    HANDLE pipe = CreateNamedPipeW(name,
        PIPE_ACCESS_DUPLEX | FILE_FLAG_OVERLAPPED | FILE_FLAG_FIRST_PIPE_INSTANCE,
        PIPE_TYPE_BYTE | PIPE_READMODE_BYTE | PIPE_WAIT | PIPE_REJECT_REMOTE_CLIENTS,
        1, 65536, 65536, 0, &security);
    DWORD error = GetLastError();
    LocalFree(descriptor);
    if (pipe == INVALID_HANDLE_VALUE) return fail("Cannot listen on the drawing pipe", error);
    OVERLAPPED connect = {0};
    connect.hEvent = CreateEventW(NULL, TRUE, FALSE, NULL);
    if (!connect.hEvent) {
        error = GetLastError();
        CloseHandle(pipe);
        return fail("Cannot create the drawing pipe connection event", error);
    }
    fputs("READY\n", stderr);
    fflush(stderr);
    BOOL connected = ConnectNamedPipe(pipe, &connect);
    if (!connected) {
        error = GetLastError();
        if (error == ERROR_IO_PENDING) {
            DWORD received;
            HANDLE waits[] = {connect.hEvent, owner};
            if (WaitForMultipleObjects(2, waits, FALSE, INFINITE) != WAIT_OBJECT_0) {
                CancelIoEx(pipe, &connect);
                GetOverlappedResult(pipe, &connect, &received, TRUE);
                CloseHandle(connect.hEvent);
                CloseHandle(pipe);
                return 0;
            }
            connected = GetOverlappedResult(pipe, &connect, &received, FALSE);
            error = GetLastError();
        } else connected = error == ERROR_PIPE_CONNECTED;
    }
    CloseHandle(connect.hEvent);
    int result;
    if (connected) {
        fputs("CONNECTED\n", stderr);
        fflush(stderr);
        result = relay(pipe, owner);
    } else result = fail("Cannot accept a drawing client", error);
    CloseHandle(pipe);
    return result;
}

static int join(const wchar_t *id, HANDLE editor) {
    wchar_t name[80];
    pipe_name(name, id);
    DWORD timeout = editor ? 10000 : 1800;
    ULONGLONG deadline = GetTickCount64() + timeout;
    DWORD error;
    do {
        HANDLE pipe = CreateFileW(name, GENERIC_READ | GENERIC_WRITE, 0, NULL, OPEN_EXISTING,
                                 FILE_FLAG_OVERLAPPED | SECURITY_SQOS_PRESENT | SECURITY_ANONYMOUS, NULL);
        if (pipe != INVALID_HANDLE_VALUE) {
            if (!verify_server(pipe)) {
                CloseHandle(pipe);
                return fail("Could not verify the LunaGlyph drawing pipe", ERROR_ACCESS_DENIED);
            }
            int result = relay(pipe, NULL);
            CloseHandle(pipe);
            return result;
        }
        error = GetLastError();
        if (error != ERROR_PIPE_BUSY && error != ERROR_FILE_NOT_FOUND) break;
        if (editor && WaitForSingleObject(editor, 0) == WAIT_OBJECT_0) break;
        Sleep(25);
    } while (GetTickCount64() < deadline);
    return fail(error == ERROR_PIPE_BUSY ? "This drawing already has a client" :
        "No matching LunaGlyph drawing pipe is available", error);
}

// Quote a Windows command-line argument, including trailing backslashes.
static wchar_t *append_argument(wchar_t *out, const wchar_t *arg) {
    *out++ = L'"';
    size_t slashes = 0;
    for (;; arg++) {
        if (*arg == L'\\') { slashes++; continue; }
        size_t count = (*arg == L'"' || !*arg) ? slashes * 2 : slashes;
        for (size_t i = 0; i < count; i++) *out++ = L'\\';
        if (!*arg) break;
        if (*arg == L'"') *out++ = L'\\';
        *out++ = *arg;
        slashes = 0;
    }
    *out++ = L'"';
    *out = 0;
    return out;
}

static int launch(const wchar_t *exe, const wchar_t *checkout, const wchar_t *profile) {
    GUID guid;
    wchar_t guid_text[40], id[37], flag[80];
    if (FAILED(CoCreateGuid(&guid)) || !StringFromGUID2(&guid, guid_text, 40)) {
        return fail("Cannot generate a drawing session ID", ERROR_GEN_FAILURE);
    }
    wmemcpy(id, guid_text + 1, 36);
    id[36] = 0;
    swprintf(flag, 80, L"--mcp --mcp-pipe=%ls", id);
    static wchar_t command[32768];
    if (2 * (wcslen(exe) + (checkout ? wcslen(checkout) : 0) + (profile ? wcslen(profile) : 0)) + 100 >=
        sizeof command / sizeof *command) {
        return fail("The LunaGlyph launch path is too long", ERROR_FILENAME_EXCED_RANGE);
    }
    wchar_t *out = append_argument(command, exe);
    if (checkout) {
        *out++ = L' ';
        out = append_argument(out, checkout);
    }
    if (profile) {
        *out++ = L' ';
        out = append_argument(out, profile);
    }
    *out++ = L' ';
    wcscpy(out, flag);
    STARTUPINFOW startup = {0};
    startup.cb = sizeof startup;
    PROCESS_INFORMATION editor = {0};
    // The editor must start as a GUI even if the MCP client set this variable.
    SetEnvironmentVariableW(L"ELECTRON_RUN_AS_NODE", NULL);
    if (!CreateProcessW(exe, command, NULL, NULL, FALSE, DETACHED_PROCESS, NULL, NULL, &startup, &editor)) {
        return fail("Cannot launch LunaGlyph", GetLastError());
    }
    CloseHandle(editor.hThread);
    int result = join(id, editor.hProcess);
    CloseHandle(editor.hProcess);
    return result;
}

int wmain(int argc, wchar_t **argv) {
    const wchar_t *attach = L"--mcp-attach=";
    if (argc == 4 && !wcscmp(argv[1], L"--serve") && session_id(argv[2])) {
        wchar_t *end;
        DWORD pid = wcstoul(argv[3], &end, 10);
        HANDLE owner = pid && !*end ? OpenProcess(SYNCHRONIZE | PROCESS_QUERY_LIMITED_INFORMATION, FALSE, pid) : NULL;
        if (!owner) return fail("Cannot find the owner of the drawing pipe", GetLastError());
        int result = same_user(owner) ? serve(argv[2], owner) : fail("Invalid drawing pipe owner", ERROR_ACCESS_DENIED);
        CloseHandle(owner);
        return result;
    }
    if (argc == 2 && !wcsncmp(argv[1], attach, wcslen(attach)) && session_id(argv[1] + wcslen(attach))) {
        return join(argv[1] + wcslen(attach), NULL);
    }
    if (argc >= 3 && argc <= 5 && !wcscmp(argv[1], L"--mcp")) {
        const wchar_t *profile = argc > 3 && !wcsncmp(argv[argc - 1], L"--user-data-dir=", 16) ? argv[--argc] : NULL;
        if (argc <= 4) return launch(argv[2], argc == 4 ? argv[3] : NULL, profile);
    }
    fputs("Use --mcp <LunaGlyph executable> [checkout path], or copy the settings from Connect an AI drawing client.\n", stderr);
    return 1;
}
