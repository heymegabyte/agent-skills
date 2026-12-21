## Private configuration

Open the final component without following links or waiting for a FIFO writer. Require an owner-only regular file. Read and validate the same descriptor and always close it. Require strict UTF-8 and reject NUL and dot components in configured paths.

Tests capture registration with temporary files and simulated file replacement. These checks assume trusted parent directories and do not prove that the worker can launch.
