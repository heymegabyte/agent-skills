# Preserve the receive boundary

Record whether a frame was already in the read buffer when sending a new request.
Only a notification may complete that frame. Avoid waiting for a server to finish a
notification before sending the next request. Bytes still outside the client buffer
carry no reliable arrival timestamp. Check all text blocks in the pinned stats response.
Keep stage diagnostics independent of provider output.
