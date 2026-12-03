.class public Lcom/shilian/linkharvest/Net;
.super Ljava/lang/Thread;

.field private static web:Landroid/webkit/WebView;

.field private id:Ljava/lang/String;
.field private method:Ljava/lang/String;
.field private url:Ljava/lang/String;
.field private headers:Ljava/lang/String;
.field private body:Ljava/lang/String;
.field private timeout:I
.field private bin:Z

.method public constructor <init>()V
    .locals 0
    invoke-direct {p0}, Ljava/lang/Thread;-><init>()V
    return-void
.end method

.method public static attach(Landroid/webkit/WebView;)V
    .locals 0
    sput-object p0, Lcom/shilian/linkharvest/Net;->web:Landroid/webkit/WebView;
    return-void
.end method

.method public static submit(Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;I)V
    .locals 1
    new-instance v0, Lcom/shilian/linkharvest/Net;
    invoke-direct {v0}, Lcom/shilian/linkharvest/Net;-><init>()V
    iput-object p0, v0, Lcom/shilian/linkharvest/Net;->id:Ljava/lang/String;
    iput-object p1, v0, Lcom/shilian/linkharvest/Net;->method:Ljava/lang/String;
    iput-object p2, v0, Lcom/shilian/linkharvest/Net;->url:Ljava/lang/String;
    iput-object p3, v0, Lcom/shilian/linkharvest/Net;->headers:Ljava/lang/String;
    iput-object p4, v0, Lcom/shilian/linkharvest/Net;->body:Ljava/lang/String;
    iput p5, v0, Lcom/shilian/linkharvest/Net;->timeout:I
    const/4 p5, 0x0
    iput-boolean p5, v0, Lcom/shilian/linkharvest/Net;->bin:Z
    invoke-virtual {v0}, Lcom/shilian/linkharvest/Net;->start()V
    return-void
.end method

# 分片下载：返回 base64 二进制
.method public static submitBin(Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;I)V
    .locals 1
    new-instance v0, Lcom/shilian/linkharvest/Net;
    invoke-direct {v0}, Lcom/shilian/linkharvest/Net;-><init>()V
    iput-object p0, v0, Lcom/shilian/linkharvest/Net;->id:Ljava/lang/String;
    iput-object p2, v0, Lcom/shilian/linkharvest/Net;->method:Ljava/lang/String;
    iput-object p3, v0, Lcom/shilian/linkharvest/Net;->url:Ljava/lang/String;
    iput-object p1, v0, Lcom/shilian/linkharvest/Net;->headers:Ljava/lang/String;
    const/4 p5, 0x0
    iput-object p5, v0, Lcom/shilian/linkharvest/Net;->body:Ljava/lang/String;
    iput p4, v0, Lcom/shilian/linkharvest/Net;->timeout:I
    const/4 p5, 0x1
    iput-boolean p5, v0, Lcom/shilian/linkharvest/Net;->bin:Z
    invoke-virtual {v0}, Lcom/shilian/linkharvest/Net;->start()V
    return-void
.end method

.method private static readText(Ljava/io/InputStream;)Ljava/lang/String;
    .locals 6
    const-string v0, ""
    if-nez p0, :cond_r0
    return-object v0
    :cond_r0

    :try_start_r
    new-instance v1, Ljava/io/BufferedReader;
    new-instance v2, Ljava/io/InputStreamReader;
    const-string v3, "UTF-8"
    invoke-direct {v2, p0, v3}, Ljava/io/InputStreamReader;-><init>(Ljava/io/InputStream;Ljava/lang/String;)V
    invoke-direct {v1, v2}, Ljava/io/BufferedReader;-><init>(Ljava/io/Reader;)V
    new-instance v2, Ljava/lang/StringBuilder;
    invoke-direct {v2}, Ljava/lang/StringBuilder;-><init>()V

    :goto_r
    invoke-virtual {v1}, Ljava/io/BufferedReader;->readLine()Ljava/lang/String;
    move-result-object v3
    if-nez v3, :cond_rbody
    goto :cond_rdone

    :cond_rbody
    invoke-virtual {v2, v3}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;
    const-string v3, "\n"
    invoke-virtual {v2, v3}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;
    goto :goto_r

    :cond_rdone
    invoke-virtual {v2}, Ljava/lang/StringBuilder;->toString()Ljava/lang/String;
    move-result-object v0
    invoke-virtual {p0}, Ljava/io/InputStream;->close()V
    :try_end_r
    .catch Ljava/lang/Exception; {:try_start_r .. :try_end_r} :catch_r
    return-object v0

    :catch_r
    move-exception v1
    return-object v0
.end method

# 读全部字节（分片用），2MB 缓冲
.method private static readBytes(Ljava/io/InputStream;)[B
    .locals 6
    const/4 v0, 0x0
    if-nez p0, :cond_b0
    return-object v0
    :cond_b0

    :try_start_b
    new-instance v1, Ljava/io/ByteArrayOutputStream;
    const v2, 0x20000
    invoke-direct {v1, v2}, Ljava/io/ByteArrayOutputStream;-><init>(I)V
    new-array v2, v2, [B

    :goto_b
    invoke-virtual {p0, v2}, Ljava/io/InputStream;->read([B)I
    move-result v3
    if-gtz v3, :cond_bbody
    goto :cond_bdone

    :cond_bbody
    const/4 v4, 0x0
    invoke-virtual {v1, v2, v4, v3}, Ljava/io/ByteArrayOutputStream;->write([BII)V
    goto :goto_b

    :cond_bdone
    invoke-virtual {v1}, Ljava/io/ByteArrayOutputStream;->toByteArray()[B
    move-result-object v0
    invoke-virtual {p0}, Ljava/io/InputStream;->close()V
    :try_end_b
    .catch Ljava/lang/Exception; {:try_start_b .. :try_end_b} :catch_b
    return-object v0

    :catch_b
    move-exception v1
    return-object v0
.end method

.method public run()V
    .locals 14
    new-instance v0, Lorg/json/JSONObject;
    invoke-direct {v0}, Lorg/json/JSONObject;-><init>()V
    const/4 v1, 0x0

    :try_start_run
    new-instance v2, Ljava/net/URL;
    iget-object v3, p0, Lcom/shilian/linkharvest/Net;->url:Ljava/lang/String;
    invoke-direct {v2, v3}, Ljava/net/URL;-><init>(Ljava/lang/String;)V
    invoke-virtual {v2}, Ljava/net/URL;->openConnection()Ljava/net/URLConnection;
    move-result-object v2
    check-cast v2, Ljava/net/HttpURLConnection;
    move-object v1, v2

    iget-object v3, p0, Lcom/shilian/linkharvest/Net;->method:Ljava/lang/String;
    if-nez v3, :cond_m
    const-string v3, "GET"
    :cond_m
    invoke-virtual {v2, v3}, Ljava/net/HttpURLConnection;->setRequestMethod(Ljava/lang/String;)V
    const/4 v4, 0x1
    invoke-virtual {v2, v4}, Ljava/net/HttpURLConnection;->setInstanceFollowRedirects(Z)V
    invoke-virtual {v2, v4}, Ljava/net/HttpURLConnection;->setDoInput(Z)V

    iget v4, p0, Lcom/shilian/linkharvest/Net;->timeout:I
    if-lez v4, :cond_to
    mul-int/lit16 v4, v4, 0x3e8
    goto :cond_to2
    :cond_to
    const v4, 0x4e20
    :cond_to2
    invoke-virtual {v2, v4}, Ljava/net/HttpURLConnection;->setConnectTimeout(I)V
    invoke-virtual {v2, v4}, Ljava/net/HttpURLConnection;->setReadTimeout(I)V

    const-string v5, "Accept-Encoding"
    const-string v6, "identity"
    invoke-virtual {v2, v5, v6}, Ljava/net/HttpURLConnection;->setRequestProperty(Ljava/lang/String;Ljava/lang/String;)V

    iget-object v5, p0, Lcom/shilian/linkharvest/Net;->headers:Ljava/lang/String;
    if-eqz v5, :cond_body
    invoke-virtual {v5}, Ljava/lang/String;->length()I
    move-result v5
    if-lez v5, :cond_body

    new-instance v5, Lorg/json/JSONObject;
    iget-object v6, p0, Lcom/shilian/linkharvest/Net;->headers:Ljava/lang/String;
    invoke-direct {v5, v6}, Lorg/json/JSONObject;-><init>(Ljava/lang/String;)V
    invoke-virtual {v5}, Lorg/json/JSONObject;->keys()Ljava/util/Iterator;
    move-result-object v6

    :goto_h
    invoke-interface {v6}, Ljava/util/Iterator;->hasNext()Z
    move-result v7
    if-nez v7, :cond_body
    invoke-interface {v6}, Ljava/util/Iterator;->next()Ljava/lang/Object;
    move-result-object v7
    check-cast v7, Ljava/lang/String;
    invoke-virtual {v5, v7}, Lorg/json/JSONObject;->optString(Ljava/lang/String;)Ljava/lang/String;
    move-result-object v8
    invoke-virtual {v2, v7, v8}, Ljava/net/HttpURLConnection;->setRequestProperty(Ljava/lang/String;Ljava/lang/String;)V
    goto :goto_h

    :cond_body
    iget-object v5, p0, Lcom/shilian/linkharvest/Net;->body:Ljava/lang/String;
    if-eqz v5, :cond_go
    invoke-virtual {v5}, Ljava/lang/String;->length()I
    move-result v5
    if-lez v5, :cond_go
    const/4 v5, 0x1
    invoke-virtual {v2, v5}, Ljava/net/HttpURLConnection;->setDoOutput(Z)V
    iget-object v5, p0, Lcom/shilian/linkharvest/Net;->body:Ljava/lang/String;
    const-string v6, "UTF-8"
    invoke-virtual {v5, v6}, Ljava/lang/String;->getBytes(Ljava/lang/String;)[B
    move-result-object v5
    invoke-virtual {v2}, Ljava/net/HttpURLConnection;->getOutputStream()Ljava/io/OutputStream;
    move-result-object v6
    invoke-virtual {v6, v5}, Ljava/io/OutputStream;->write([B)V
    invoke-virtual {v6}, Ljava/io/OutputStream;->flush()V
    invoke-virtual {v6}, Ljava/io/OutputStream;->close()V

    :cond_go
    invoke-virtual {v2}, Ljava/net/HttpURLConnection;->getResponseCode()I
    move-result v5
    const-string v6, "code"
    invoke-virtual {v0, v6, v5}, Lorg/json/JSONObject;->put(Ljava/lang/String;I)Lorg/json/JSONObject;

    const-string v6, "len"
    invoke-virtual {v2}, Ljava/net/HttpURLConnection;->getContentLength()I
    move-result v7
    invoke-virtual {v0, v6, v7}, Lorg/json/JSONObject;->put(Ljava/lang/String;I)Lorg/json/JSONObject;

    const-string v6, "cr"
    invoke-virtual {v2}, Ljava/net/HttpURLConnection;->getHeaderField(Ljava/lang/String;)Ljava/lang/String;
    move-result-object v6
    if-eqz v6, :cond_cr
    const-string v7, "Content-Range"
    invoke-virtual {v0, v7, v6}, Lorg/json/JSONObject;->put(Ljava/lang/String;Ljava/lang/Object;)Lorg/json/JSONObject;

    :cond_cr
    const-string v6, "ar"
    invoke-virtual {v2}, Ljava/net/HttpURLConnection;->getHeaderField(Ljava/lang/String;)Ljava/lang/String;
    move-result-object v6
    if-eqz v6, :cond_ar
    const-string v7, "Accept-Ranges"
    invoke-virtual {v0, v7, v6}, Lorg/json/JSONObject;->put(Ljava/lang/String;Ljava/lang/Object;)Lorg/json/JSONObject;

    :cond_ar
    const/16 v6, 0x190
    if-lt v5, v6, :cond_in
    invoke-virtual {v2}, Ljava/net/HttpURLConnection;->getErrorStream()Ljava/io/InputStream;
    move-result-object v6
    goto :cond_rd

    :cond_in
    invoke-virtual {v2}, Ljava/net/HttpURLConnection;->getInputStream()Ljava/io/InputStream;
    move-result-object v6

    :cond_rd
    iget-boolean v7, p0, Lcom/shilian/linkharvest/Net;->bin:Z
    if-eqz v7, :cond_text
    invoke-static {v6}, Lcom/shilian/linkharvest/Net;->readBytes(Ljava/io/InputStream;)[B
    move-result-object v7
    if-nez v7, :cond_b64
    const-string v7, "b64"
    const-string v8, ""
    invoke-virtual {v0, v7, v8}, Lorg/json/JSONObject;->put(Ljava/lang/String;Ljava/lang/Object;)Lorg/json/JSONObject;
    goto :cond_dsc

    :cond_b64
    const-string v8, "b64"
    const/4 v9, 0x2
    invoke-static {v7, v9}, Landroid/util/Base64;->encodeToString([BI)Ljava/lang/String;
    move-result-object v10
    invoke-virtual {v0, v8, v10}, Lorg/json/JSONObject;->put(Ljava/lang/String;Ljava/lang/Object;)Lorg/json/JSONObject;
    const-string v8, "bytes"
    array-length v7, v7
    invoke-virtual {v0, v8, v7}, Lorg/json/JSONObject;->put(Ljava/lang/String;I)Lorg/json/JSONObject;
    goto :cond_dsc

    :cond_text
    invoke-static {v6}, Lcom/shilian/linkharvest/Net;->readText(Ljava/io/InputStream;)Ljava/lang/String;
    move-result-object v7
    const-string v8, "body"
    invoke-virtual {v0, v8, v7}, Lorg/json/JSONObject;->put(Ljava/lang/String;Ljava/lang/Object;)Lorg/json/JSONObject;

    :cond_dsc
    const-string v7, "headers"
    invoke-static {v2}, Lcom/shilian/linkharvest/Net;->hdr(Ljava/net/HttpURLConnection;)Ljava/lang/String;
    move-result-object v8
    invoke-virtual {v0, v7, v8}, Lorg/json/JSONObject;->put(Ljava/lang/String;Ljava/lang/Object;)Lorg/json/JSONObject;

    :try_start_url
    const-string v7, "url"
    invoke-virtual {v2}, Ljava/net/HttpURLConnection;->getURL()Ljava/net/URL;
    move-result-object v8
    invoke-virtual {v8}, Ljava/net/URL;->toString()Ljava/lang/String;
    move-result-object v8
    invoke-virtual {v0, v7, v8}, Lorg/json/JSONObject;->put(Ljava/lang/String;Ljava/lang/Object;)Lorg/json/JSONObject;
    :try_end_url
    .catch Ljava/lang/Exception; {:try_start_url .. :try_end_url} :catch_url

    :catch_url
    invoke-virtual {v2}, Ljava/net/HttpURLConnection;->disconnect()V
    const/4 v1, 0x0

    :try_end_run
    .catch Ljava/lang/Exception; {:try_start_run .. :try_end_run} :catch_run
    goto :done

    :catch_run
    move-exception v2
    :try_start_err
    const-string v3, "code"
    const/4 v4, -0x1
    invoke-virtual {v0, v3, v4}, Lorg/json/JSONObject;->put(Ljava/lang/String;I)Lorg/json/JSONObject;
    const-string v3, "error"
    invoke-virtual {v2}, Ljava/lang/Exception;->toString()Ljava/lang/String;
    move-result-object v4
    invoke-virtual {v0, v3, v4}, Lorg/json/JSONObject;->put(Ljava/lang/String;Ljava/lang/Object;)Lorg/json/JSONObject;
    :try_end_err
    .catch Ljava/lang/Exception; {:try_start_err .. :try_end_err} :catch_err

    :catch_err
    if-eqz v1, :cond_done
    invoke-virtual {v1}, Ljava/net/HttpURLConnection;->disconnect()V

    :cond_done
    :done
    invoke-virtual {v0}, Lorg/json/JSONObject;->toString()Ljava/lang/String;
    move-result-object v0
    invoke-static {v0}, Lorg/json/JSONObject;->quote(Ljava/lang/String;)Ljava/lang/String;
    move-result-object v0

    new-instance v1, Ljava/lang/StringBuilder;
    invoke-direct {v1}, Ljava/lang/StringBuilder;-><init>()V
    const-string v2, "window.XS_NET&&XS_NET(\""
    invoke-virtual {v1, v2}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;
    iget-object v2, p0, Lcom/shilian/linkharvest/Net;->id:Ljava/lang/String;
    invoke-virtual {v1, v2}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;
    const-string v2, "\","
    invoke-virtual {v1, v2}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;
    invoke-virtual {v1, v0}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;
    const-string v0, ");"
    invoke-virtual {v1, v0}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;
    invoke-virtual {v1}, Ljava/lang/StringBuilder;->toString()Ljava/lang/String;
    move-result-object v0

    sget-object v1, Lcom/shilian/linkharvest/Net;->web:Landroid/webkit/WebView;
    invoke-static {v1, v0}, Lcom/shilian/linkharvest/Ui;->post(Landroid/webkit/WebView;Ljava/lang/String;)V
    return-void
.end method

.method private static hdr(Ljava/net/HttpURLConnection;)Ljava/lang/String;
    .locals 5
    new-instance v0, Lorg/json/JSONObject;
    invoke-direct {v0}, Lorg/json/JSONObject;-><init>()V

    :try_start_h
    const-string v1, "Location"
    invoke-virtual {p0, v1}, Ljava/net/HttpURLConnection;->getHeaderField(Ljava/lang/String;)Ljava/lang/String;
    move-result-object v1
    if-eqz v1, :cond_h1
    const-string v2, "Location"
    invoke-virtual {v0, v2, v1}, Lorg/json/JSONObject;->put(Ljava/lang/String;Ljava/lang/Object;)Lorg/json/JSONObject;

    :cond_h1
    const-string v1, "Content-Type"
    invoke-virtual {p0, v1}, Ljava/net/HttpURLConnection;->getHeaderField(Ljava/lang/String;)Ljava/lang/String;
    move-result-object v1
    if-eqz v1, :cond_h2
    const-string v2, "Content-Type"
    invoke-virtual {v0, v2, v1}, Lorg/json/JSONObject;->put(Ljava/lang/String;Ljava/lang/Object;)Lorg/json/JSONObject;

    :cond_h2
    const-string v1, "Set-Cookie"
    invoke-virtual {p0, v1}, Ljava/net/HttpURLConnection;->getHeaderField(Ljava/lang/String;)Ljava/lang/String;
    move-result-object v1
    if-eqz v1, :cond_h3
    const-string v2, "Set-Cookie"
    invoke-virtual {v0, v2, v1}, Lorg/json/JSONObject;->put(Ljava/lang/String;Ljava/lang/Object;)Lorg/json/JSONObject;
    :cond_h3
    :try_end_h
    .catch Ljava/lang/Exception; {:try_start_h .. :try_end_h} :catch_h

    :catch_h
    invoke-virtual {v0}, Lorg/json/JSONObject;->toString()Ljava/lang/String;
    move-result-object v0
    return-object v0
.end method
